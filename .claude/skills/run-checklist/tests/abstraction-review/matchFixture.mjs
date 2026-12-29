import { createAbstractionsFile, createPlace, createRelation, createStatedText } from "./abstractionsFixture.mjs";

export const NO_NARROWINGS = Object.freeze([]);

export const createNarrowing = (checkId, abstractionIdPrefix) => ({
  checkId,
  abstractionNames: [],
  abstractionIdPrefix,
  conventionsFile: ".claude/rules/conventions/orders.md",
  line: `- Narrows: ${checkId} leaves out under \`${abstractionIdPrefix}\``,
});

export const ORDER_ID = "design:/order";

export const DISCOUNT_ID = "design:/order/discount-value";

export const CHECKOUT_ID = "design:/checkout-service";

export const PRICING_ID = "design:/pricing-service";

export const COUPON_RULE_ID = "design:/coupon-rule";

export const SHIPPING_RULE_ID = "design:/shipping-rule";

export const SHOP_LINE_COUNT = 40;

export const createShopSourceTextByPathMap = () => new Map([["document.md", Array.from({ length: SHOP_LINE_COUNT }, (_, index) => `line ${index + 1} of the shop document`)]]);

export const createOrder = overrides => ({
  id: ORDER_ID,
  name: "Order",
  namePlace: createPlace(3),
  visiblePart: createStatedText("1 order of a customer, from checkout to delivery", createPlace(4)),
  limits: [],
  places: [createPlace(3)],
  ...overrides,
});

export const createDiscountValue = overrides => ({
  id: DISCOUNT_ID,
  name: "discountValue",
  namePlace: createPlace(8),
  enclosingAbstractionId: ORDER_ID,
  sourceWord: createStatedText("field", createPlace(7)),
  visiblePart: createStatedText("the percentage off the order total, or a fixed amount in cents when the coupon type is FIXED", createPlace(8)),
  limits: [],
  places: [createPlace(8)],
  ...overrides,
});

export const createService = (id, name, line) => ({
  id,
  name,
  namePlace: createPlace(line),
  limits: [],
  places: [createPlace(line)],
});

export const createRule = (id, name, line, decisionText) => ({
  ...createService(id, name, line),
  decision: createStatedText(decisionText, createPlace(line)),
});

export const createWritesRelation = (fromId, toId, line) => createRelation({ kind: "writes", fromId, toId, place: createPlace(line), text: `the service sets the data of ${toId}` });

export const createShopFile = () =>
  createAbstractionsFile(
    [
      createOrder(),
      createDiscountValue(),
      createService(CHECKOUT_ID, "Checkout service", 12),
      createService(PRICING_ID, "Pricing service", 14),
      createRule(COUPON_RULE_ID, "Coupon rule", 20, "a coupon of type FIXED is an amount in cents"),
      createRule(SHIPPING_RULE_ID, "Shipping rule", 22, "an order over 50 euros ships free"),
    ],
    [createWritesRelation(CHECKOUT_ID, DISCOUNT_ID, 12), createWritesRelation(PRICING_ID, DISCOUNT_ID, 14)],
  );

export const PARTY_ORDER_ID = "design:/party-order";

const PARTY_ORDER_PART_NAMES = Object.freeze(["Guest list", "Menu", "Balloon size", "Balloon colour"]);

const createPartId = name => `${PARTY_ORDER_ID}/${name.toLowerCase().replaceAll(" ", "-")}`;

export const MENU_ID = createPartId("Menu");

export const createPartyFile = () => {
  const partyOrder = createService(PARTY_ORDER_ID, "Party order", 2);
  const parts = PARTY_ORDER_PART_NAMES.map((name, index) => ({ ...createService(createPartId(name), name, 3 + index), enclosingAbstractionId: PARTY_ORDER_ID }));
  return createAbstractionsFile([partyOrder, ...parts]);
};

export const APPENDIX_ID = "document:/appendix";

export const NEXT_APPENDIX_ID = "document:/appendix-b";

export const DELIVERY_ID = "design:/delivery-service";

export const BOOKING_ID = "design:/delivery-service/book-delivery";

export const ORDER_SERVICE_ID = "design:/order-service";

export const createSectionFile = () => {
  const createPart = (id, name, line, enclosingAbstractionId) => ({
    ...createService(id, name, line),
    visiblePart: createStatedText(`what ${name} shows`, createPlace(line)),
    enclosingAbstractionId,
  });
  return createAbstractionsFile([
    createPart(APPENDIX_ID, "Appendix", 2),
    createPart(DELIVERY_ID, "Delivery service", 4, APPENDIX_ID),
    createPart(BOOKING_ID, "Book delivery", 6, DELIVERY_ID),
    createPart(NEXT_APPENDIX_ID, "Appendix B", 10),
    createPart(ORDER_SERVICE_ID, "Order service", 12, NEXT_APPENDIX_ID),
    createPart(COUPON_RULE_ID, "Coupon rule", 3, ORDER_SERVICE_ID),
  ]);
};
