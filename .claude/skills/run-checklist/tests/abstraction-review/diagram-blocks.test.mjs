import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER } from "./documentExtractFixture.mjs";

const { MERMAID_READER } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "readers/diagrams/MermaidReader.mjs"));
const { PLANTUML_READER } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "readers/diagrams/PlantUmlReader.mjs"));

const readMermaid = text => MERMAID_READER.readBlock({ formWord: "mermaid", lines: text.split("\n"), firstLine: 1 });

const readPlantUml = text => PLANTUML_READER.readBlock({ formWord: "plantuml", lines: text.split("\n"), firstLine: 1 });

function listPlaces(reading) {
  const namesByKeyMap = new Map(reading.abstractions.map(({ key, name }) => [key, name.text]));
  return Object.fromEntries(reading.abstractions.map(({ name, enclosingKey }) => [name.text, namesByKeyMap.get(enclosingKey) ?? null]));
}

const listRelations = reading => reading.relations.map(({ relation, fromKey, toKey }) => `${fromKey} ${relation ?? "open"} ${toKey}`);

const listUnread = reading => reading.unread.map(({ fromLine, toLine, reason }) => `${fromLine}-${toLine} ${reason}`);

test("should read the participants and the messages of a sequence diagram when it holds notes, choices and looks", () => {
  // when
  const reading = readMermaid(`sequenceDiagram
    autonumber
    title Checkout
    Web-App->>+C: place the order
    participant C as Cart service<br/>(Java)
    participant "Order table" as DB
    Note over C,DB: keeps the order 30 days
    activate C
    alt cart is empty
        C-->>Web-App: refuse
    else cart has lines
        loop each line
            C->>DB: save
        end
    end
    C-)Mail: order placed
    deactivate C`);

  // then
  assert.deepEqual(listPlaces(reading), { "Web-App": null, "Cart service (Java)": null, "Order table": null, Mail: null });
  assert.deepEqual(listRelations(reading), ["Web-App calls C", "C calls DB", "C calls Mail"]);
  assert.deepEqual(reading.returnMessages.map(({ text }) => text.text), ["refuse"]);
  assert.deepEqual(listUnread(reading), ["7-7 a note is not read"]);
});

test("should keep 2 participants apart when their labels differ only after the line break", () => {
  // when
  const reading = readMermaid("sequenceDiagram\nparticipant S as Order<br/>service\nparticipant T as Order<br/>table");

  // then
  assert.deepEqual(Object.keys(listPlaces(reading)), ["Order service", "Order table"]);
});

test("should read a message when the name of its sender starts with a word of the language", () => {
  // when
  const reading = readMermaid("sequenceDiagram\nqueue ->> Worker: deliver\npar-service->>B: x\nref-data->>B: x\nnote-service->>B: x\nreturn-service->>B: x");

  // then
  assert.deepEqual(listRelations(reading), ["queue calls Worker", "par-service calls B", "ref-data calls B", "note-service calls B", "return-service calls B"]);
  assert.deepEqual(reading.unread, []);
});

test("should read the boxes, the groups and the arrows of a flowchart when it holds shapes, a question and styles", () => {
  // when
  const reading = readMermaid(`flowchart LR
    A["Web shop (v2)"] -->|asks| B(Cart service)
    B -- saves the cart --> C[(Order table)]
    B --> D{Is it paid?} -->|yes| E[[Parcel service]]
    subgraph back [Back office]
        direction TB
        E ==> F{{Mail}} & G[/Report/]
    end
    A -.-> back
    classDef big fill:#fff,stroke:#333
    class A,B big;
    style C fill:#eee
    linkStyle 0 stroke:red`);

  // then
  assert.deepEqual(listPlaces(reading), {
    "Web shop (v2)": null,
    "Cart service": null,
    "Order table": null,
    "Parcel service": "Back office",
    "Back office": null,
    Mail: "Back office",
    Report: "Back office",
  });
  assert.deepEqual(listRelations(reading), ["A open B", "B open C", "E depends F", "E depends G", "A depends back"]);
  assert.deepEqual([...new Set(reading.unread.map(({ fromLine }) => fromLine))], [4]);
});

test("should make no box of a word when it stands in a label over several lines", () => {
  // when
  const quoted = readMermaid("flowchart TD\nA[\"Order\nservice\nkeeps orders\"]\nB[Mail]");
  const unquoted = readMermaid("flowchart TD\nA[Order\nservice\nkeeps orders]\nB[Mail]");

  // then
  for (const reading of [quoted, unquoted]) {
    assert.deepEqual(listPlaces(reading), { Mail: null });
    assert.deepEqual(listUnread(reading), ["2-4 a label over several lines is not read"]);
  }
});

test("should close only its own group when a subgraph has no title", () => {
  // when
  const reading = readMermaid("flowchart TD\nsubgraph shop [Cheese shop]\nsubgraph\nA[Cart]\nend\nB[Order]\nend\nC[Mail]");

  // then
  assert.deepEqual(listPlaces(reading), { "Cheese shop": null, Cart: "Cheese shop", Order: "Cheese shop", Mail: null });
});

test("should give no relation when a line of a flowchart shows no direction and 2 when it points both ways", () => {
  // when
  const reading = readMermaid("flowchart TD\nA --- B\nA -- shares --- B\nA --o B\nC <--> D");

  // then
  assert.deepEqual(listRelations(reading), ["C depends D", "D depends C"]);
  assert.deepEqual(listUnread(reading), ["2-4 a line that shows no direction is not read as a relation"]);
  assert.deepEqual(Object.keys(listPlaces(reading)), ["A", "B", "C", "D"]);
});

test("should read the states of a state diagram when it holds regions, a choice and a note", () => {
  // when
  const reading = readMermaid(`stateDiagram-v2
    [*] --> Active
    state "Paid order" as Paid
    Active --> Paid : payment arrives
    state Fulfilment {
        [*] --> Picking
        Picking --> Packed : all lines picked
        --
        [*] --> Billing
    }
    Paid --> Fulfilment
    state check <<choice>>
    Fulfilment --> check
    check --> Sent : courier found
    note right of Active
        keeps 30 days
    end note`);

  // then
  assert.deepEqual(listPlaces(reading), { Active: null, "Paid order": null, Fulfilment: null, Picking: "Fulfilment", Packed: "Fulfilment", Billing: "Fulfilment", Sent: null });
  assert.deepEqual(listUnread(reading), ["14-14 the words of an arrow that leaves no state are not read", "15-17 a note is not read"]);
});

test("should keep the id of a state as its name when a line describes the state", () => {
  // when
  const reading = readMermaid("stateDiagram-v2\nPaid : the card was charged");

  // then
  assert.equal(reading.abstractions[0].name.text, "Paid");
  assert.equal(reading.abstractions[0].visiblePart.text, "the card was charged");
});

test("should place no element in a boundary when only a relation inside the boundary names it", () => {
  // when
  const reading = readMermaid(`C4Container
    title Containers of the cheese shop
    Person(customer, "Customer", "Buys cheese")
    System_Boundary(shop, "Cheese shop") {
        Container(cart, "Cart service", "Java, Spring", "Keeps the cart")
        ContainerDb(db, "Order table", "PostgreSQL", "Keeps orders")
        Rel(cart, mail, "Sends the receipt", "SMTP")
    }
    System_Ext(mail, "Mail provider")
    Rel(customer, cart, "Fills")
    UpdateLayoutConfig($c4ShapeInRow="3")`);

  // then
  assert.deepEqual(listPlaces(reading), { Customer: null, "Cheese shop": null, "Cart service": "Cheese shop", "Order table": "Cheese shop", "Mail provider": null });
  assert.deepEqual(listRelations(reading), ["cart open mail", "customer open cart"]);
  assert.deepEqual(listUnread(reading), ["7-7 the technology of a relation is not read"]);
});

test("should place no element in a deployment node when its braces hold nothing", () => {
  // when
  const reading = readPlantUml(`@startuml
!include https://raw.githubusercontent.com/plantuml-stdlib/C4-PlantUML/master/C4_Container.puml
LAYOUT_WITH_LEGEND()
Deployment_Node(old, "Old server", "Debian") { }
System_Boundary(shop, "Cheese shop")
{
  Container(cart, "Cart service", "Java", $descr="Keeps the cart")
}
Person(customer, "Customer")
Rel_D(customer, cart, "Fills", "HTTPS")
@enduml`);

  // then
  assert.deepEqual(listPlaces(reading), { "Old server": null, "Cheese shop": null, "Cart service": "Cheese shop", Customer: null });
  assert.deepEqual(listRelations(reading), ["customer open cart"]);
  assert.deepEqual(listUnread(reading), ["10-10 the technology of a relation is not read"]);
});

test("should place no element in a C4 boundary when the boundary has no braces", () => {
  // when
  const reading = readPlantUml("!include <C4/C4_Sequence>\nBoundary(shop, \"Cheese shop\")\nContainer(cart, \"Cart service\")\nBoundary_End()\nPerson(customer, \"Customer\")");

  // then
  assert.deepEqual(listPlaces(reading), { "Cheese shop": null, "Cart service": null, Customer: null });
  assert.deepEqual(listUnread(reading), ["4-4 the end of a boundary with no braces is not read"]);
});

const COMPONENT_LINES = `@startuml
actor "Shop customer" as cust
package "Cheese shop" {
  together {
    [Cart service] <<Java>> as cart
    component "Order service" as orders <<Java>>
  }
  database "Orders" as db
  storage "Blob store" as blob
}
cust --> cart : fills
orders -left-> db : saves
orders ..> blob : writes
note "Kept 30 days" as N1
N1 .. db
@enduml`;

test("should read a component diagram when an actor stands first and a layout group stands in a package", () => {
  // when
  const reading = readPlantUml(COMPONENT_LINES);

  // then
  assert.deepEqual(listPlaces(reading), {
    "Shop customer": null,
    "Cheese shop": null,
    "Cart service": "Cheese shop",
    "Order service": "Cheese shop",
    Orders: "Cheese shop",
    "Blob store": "Cheese shop",
  });
  assert.deepEqual(listRelations(reading), ["cust open cart", "orders open db", "orders open blob"]);
  assert.deepEqual(listUnread(reading), ["5-6 a stereotype is not read", "14-14 a note is not read", "15-15 a line that shows no direction is not read as a relation"]);
});

test("should list the arrow and make no box when the declaration of an alias is not read", () => {
  // when
  const reading = readPlantUml("[Cart service] as cart\nwidget \"Blob store\" as blob\ncart --> blob : writes");

  // then
  assert.deepEqual(listPlaces(reading), { "Cart service": null });
  assert.deepEqual(reading.relations, []);
  assert.deepEqual(listUnread(reading), ["2-2 the reader does not know this line", "3-3 an arrow at a thing whose declaration is not read is not read"]);
});

test("should read a class diagram when a package stands first", () => {
  // when
  const reading = readPlantUml(`@startuml
package "Cheese shop" {
  abstract class Basket<T> {
    - price : decimal(10,2)
    # status : String
    +total(rate : int) : Money
    -items : List = new ArrayList()
  }
  class Cart <<Entity>> extends Basket
  interface Priced
  Cart ..|> Priced
  Cart "1" *-- "many" OrderLine : holds
  together {
    class Order
    class Parcel
  }
}
Order *-- Money
Cart *-- Money
@enduml`);

  // then
  assert.deepEqual(listPlaces(reading), {
    "Cheese shop": null,
    Basket: "Cheese shop",
    Cart: "Cheese shop",
    Priced: "Cheese shop",
    OrderLine: "Cart",
    Order: "Cheese shop",
    Parcel: "Cheese shop",
    Money: null,
    total: "Basket",
  });
  assert.deepEqual(reading.abstractions.find(({ name }) => name.text === "Basket").limits.map(({ text }) => text), ["- price : decimal(10,2)", "# status : String", "-items : List = new ArrayList()"]);
  assert.deepEqual(listRelations(reading), ["Cart depends Basket", "Cart depends Priced"]);
  assert.deepEqual(listUnread(reading), [
    "3-3 a type parameter is not read",
    "9-9 a stereotype is not read",
    "12-12 the count at an end of a relation is not read",
    "12-12 the words of an arrow from a whole to its part are not read",
    "18-19 a part of 2 wholes is placed in none of them",
  ]);
});

for (const head of ["class Repo<Cart, List<Id>> {", "class Repo $tag {"]) {
  test(`should list the whole body and make no class of a member when the head is ${head}`, () => {
    // when
    const reading = readPlantUml(`class Order\n${head}\nstatus : String\n}\nclass Parcel`);

    // then
    assert.deepEqual(listPlaces(reading), { Order: null, Parcel: null });
    assert.deepEqual(listUnread(reading), ["2-4 a part whose first line the reader does not know is not read"]);
  });
}

test("should keep the shown name of each participant when a PlantUML sequence diagram gives it with or without quotes", () => {
  // when
  const reading = readPlantUml(`@startuml
participant OrderService as OS
participant "Worker #1" as W1
participant "Worker #2" as W2
queue Mail
box "Back office" #LightBlue
  database "Order\\ntable" as DB
end box
OS -> W1 ++ : pick
W1 -> W2 --++ : hand over
W2 -> DB : save
return done
ref over OS, W1 : refund
@enduml`);

  // then
  assert.deepEqual(listPlaces(reading), { OrderService: null, "Worker #1": null, "Worker #2": null, Mail: null, "Back office": null, "Order table": "Back office" });
  assert.deepEqual(listRelations(reading), ["OS calls W1", "W1 calls W2", "W2 open DB"]);
  assert.deepEqual(listUnread(reading), ["12-12 an answer arrow is not read", "13-13 a reference to another diagram is not read"]);
});

test("should read an entity when its name is a word of the language", () => {
  // when
  const reading = readMermaid(`erDiagram
    CUSTOMER ||--o{ ORDER : places
    ORDER {
        string id PK
        string status "paid or open"
        decimal(10,2) total
    }
    link {
        string url
    }
    NOTE {
        string text
    }
    ORDER ||--|{ NOTE : has`);

  // then
  assert.deepEqual(listPlaces(reading), { CUSTOMER: null, ORDER: null, link: null, NOTE: null, id: "ORDER", status: "ORDER", url: "link", text: "NOTE" });
  assert.deepEqual(listRelations(reading), ["CUSTOMER open ORDER", "ORDER open NOTE"]);
  assert.deepEqual(listUnread(reading), [
    "2-2 the count at an end of a relation is not read",
    "6-6 the reader does not know this line",
    "14-14 the count at an end of a relation is not read",
  ]);
});

test("should list the arrow and make no box of the id when the label of a flowchart box is not read", () => {
  // when
  const reading = readMermaid("flowchart TD\nA[\"Order\nservice\"]\nB[Cart<br/>service]\nA --> B");

  // then
  assert.deepEqual(listPlaces(reading), { "Cart service": null });
  assert.deepEqual(reading.relations, []);
  assert.deepEqual(listUnread(reading), ["2-3 a label over several lines is not read", "5-5 an arrow at a thing whose declaration is not read is not read"]);
});

test("should keep 2 boxes of a flowchart when the label of the first is the id of the second", () => {
  // when
  const reading = readMermaid("flowchart TD\napi[Orders] --> Orders[(Order table)]");

  // then
  assert.deepEqual(reading.abstractions.map(({ key, name }) => [key, name.text]), [["api", "Orders"], ["Orders", "Order table"]]);
  assert.deepEqual(listRelations(reading), ["api depends Orders"]);
});

test("should read each class when a supertype takes a type argument and a field is named title", () => {
  // when
  const reading = readPlantUml(`class CartStore implements Store<Cart> {
  +save(cart : Cart)
}
class Book {
  title
  author
}
Order *-- Book
entity Parcel {
  * id : number
}
Order ||--o{ Parcel`);

  // then
  assert.deepEqual(listPlaces(reading), { CartStore: null, Store: null, Book: "Order", Order: null, Parcel: null, save: "CartStore" });
  assert.deepEqual(reading.abstractions.find(({ name }) => name.text === "Book").limits.map(({ text }) => text), ["title", "author"]);
  assert.deepEqual(listRelations(reading), ["CartStore depends Store"]);
  assert.deepEqual(listUnread(reading), [
    "1-1 a type parameter is not read",
    "12-12 the count at an end of a relation is not read",
    "12-12 a line that shows no direction is not read as a relation",
  ]);
});

test("should give 1 relation for each supertype when a type argument holds a comma and a type argument", () => {
  // when
  const reading = readPlantUml("class CartStore extends Base<Cart, List<Id>> implements Store<Cart>, Closeable");

  // then
  assert.deepEqual(listRelations(reading), ["CartStore depends Base", "CartStore depends Store", "CartStore depends Closeable"]);
});

test("should make no method of a comment when the comment stands in the body of a class", () => {
  // when
  const reading = readPlantUml("class Cart {\n' save(cart) is old\n/' load(cart)\nis old '/\n+total()\n}");

  // then
  assert.deepEqual(listPlaces(reading), { Cart: null, total: "Cart" });
  assert.deepEqual(reading.unread, []);
});

test("should read a relation of 2 entities from the left when it has words and list its counts", () => {
  // when
  const reading = readPlantUml("entity Customer\nentity Order\nCustomer ||--o{ Order : places");

  // then
  assert.deepEqual(listPlaces(reading), { Customer: null, Order: null });
  assert.deepEqual(listRelations(reading), ["Customer open Order"]);
  assert.deepEqual(listUnread(reading), ["3-3 the count at an end of a relation is not read"]);
});

test("should list only the line of an actor between colons when the diagram is a component diagram", () => {
  // when
  const reading = readPlantUml(`actor Customer
package "Cheese shop" {
  [Cart service] as cart
  database Orders
}
:Customer: --> cart`);

  // then
  assert.deepEqual(listPlaces(reading), { Customer: null, "Cheese shop": null, "Cart service": "Cheese shop", Orders: "Cheese shop" });
  assert.deepEqual(listUnread(reading), ["6-6 the reader does not know this line"]);
});

test("should list the whole note when it stands at a member of a class", () => {
  // when
  const reading = readPlantUml("class Cart\nnote right of Cart::total\nRule: pay first\nend note");

  // then
  assert.deepEqual(listPlaces(reading), { Cart: null });
  assert.deepEqual(listUnread(reading), ["2-4 a note is not read"]);
});

test("should give 2 calls when a message points both ways", () => {
  // when
  const readings = [readPlantUml("participant A\nA <-> B : compare"), readMermaid("sequenceDiagram\nA<<->>B: compare")];

  // then
  for (const reading of readings) assert.deepEqual(listRelations(reading), ["A calls B", "B calls A"]);
});

test("should list the arrows and the members and make no class of the id when the label of a Mermaid class is not read", () => {
  // when
  const reading = readMermaid(`classDiagram
    class Order["Order
    service"] {
        status : String
    }
    class Parcel~T~["Parcel
    service"]
    class Cart
    Cart --> Order
    Order : +total()
    Parcel --> Cart`);

  // then
  assert.deepEqual(listPlaces(reading), { Cart: null });
  assert.deepEqual(reading.relations, []);
  assert.deepEqual(listUnread(reading), [
    "2-7 a label over several lines is not read",
    "9-9 an arrow at a thing whose declaration is not read is not read",
    "10-10 the words of a thing whose declaration is not read are not read",
    "11-11 an arrow at a thing whose declaration is not read is not read",
  ]);
});

test("should keep the boxes of the outer group when the title of an inner subgraph is not read", () => {
  // when
  const reading = readMermaid(`flowchart TD
    subgraph shop [Cheese shop]
        subgraph back ["Back
        office"]
            A[Cart]
        end
        B[Order]
    end
    C[Mail] --> back`);

  // then
  assert.deepEqual(listPlaces(reading), { "Cheese shop": null, Cart: "Cheese shop", Order: "Cheese shop", Mail: null });
  assert.deepEqual(reading.relations, []);
  assert.deepEqual(listUnread(reading), ["3-4 a label over several lines is not read", "9-9 an arrow at a thing whose declaration is not read is not read"]);
});
