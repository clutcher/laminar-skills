import { AbstractionsFileStop } from "./AbstractionsFileStop.mjs";

export class UnknownKeysStop extends AbstractionsFileStop {
  constructor({ unknownKeys, fault, wayOut }, placeOfTheMovedKeys = "") {
    super(`${fault}${placeOfTheMovedKeys}${wayOut}`);
    this.unknownKeys = unknownKeys;
    this.fault = fault;
    this.wayOut = wayOut;
  }

  createStopWithThePlaceOfTheMovedKeys(placeOfTheMovedKeys) {
    return new UnknownKeysStop(this, placeOfTheMovedKeys);
  }
}
