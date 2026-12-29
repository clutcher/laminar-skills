import { Scale as ScaleOfTheGraph } from "../../../code/index.mjs";
import { Scale } from "../../../abstractions/Abstraction.mjs";

const SCALE_OF_THE_GRAPH_BY_SCALE_MAP = new Map([
  [Scale.VARIABLE, ScaleOfTheGraph.VARIABLE.name],
  [Scale.METHOD, ScaleOfTheGraph.METHOD.name],
  [Scale.CLASS, ScaleOfTheGraph.CLASS.name],
  [Scale.MODULE, ScaleOfTheGraph.MODULE.name],
  [Scale.SYSTEM, ScaleOfTheGraph.APPLICATION.name],
]);

const SCALE_BY_SCALE_OF_THE_GRAPH_MAP = new Map([...SCALE_OF_THE_GRAPH_BY_SCALE_MAP].map(([scale, scaleOfTheGraph]) => [scaleOfTheGraph, scale]));

export const convertToScaleOfTheGraph = scale => SCALE_OF_THE_GRAPH_BY_SCALE_MAP.get(scale);

export const convertToScale = scaleOfTheGraph => SCALE_BY_SCALE_OF_THE_GRAPH_MAP.get(scaleOfTheGraph);
