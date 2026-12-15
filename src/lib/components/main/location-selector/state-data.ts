import type { StateProps } from "./types";

const stateFiles = import.meta.glob<StateProps[]>("../../../data/states/*.json", {
  import: "default",
});

export async function loadStates(countryId: number): Promise<StateProps[]> {
  const load = stateFiles[`../../../data/states/${countryId}.json`];
  return load ? load() : [];
}
