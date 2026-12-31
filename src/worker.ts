import { search } from "./search";
import { imitate } from "./policy";
self.onmessage = async ({ data }) => {
  try {
    if (!data.personal)
      return self.postMessage(search(data.s, data.history, data.ms));
    const response = await fetch("/policy.bin");
    if (!response.ok) throw Error("Model unavailable");
    self.postMessage(
      imitate(data.s, new Float32Array(await response.arrayBuffer())),
    );
  } catch {
    self.postMessage({ error: true });
  }
};
