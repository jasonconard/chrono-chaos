import { type Job, work } from "../craft/workshop";

/** Un ouvrier : il fait ce qu'on lui demande, et rend ses tableaux sans les copier */
const port = self as unknown as {
  onmessage: ((event: MessageEvent<Job>) => void) | null;
  postMessage(message: unknown, transfer: Transferable[]): void;
};

port.onmessage = ({ data }) => {
  const [result, buffers] = work(data, () => performance.now());
  port.postMessage(result, buffers);
};
