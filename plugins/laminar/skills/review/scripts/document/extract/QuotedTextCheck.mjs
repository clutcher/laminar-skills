import { AbstractionsCheck } from "./AbstractionsCheck.mjs";
import { readEndpointName } from "./EndpointName.mjs";

export class QuotedTextCheck extends AbstractionsCheck {
  isStated(text, place) {
    if (super.isStated(text, place)) return true;

    const endpoint = readEndpointName(text);
    return endpoint !== undefined && super.isStated(endpoint.method, place) && super.isStated(endpoint.location, place);
  }
}
