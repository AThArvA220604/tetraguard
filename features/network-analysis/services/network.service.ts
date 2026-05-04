import { api } from "@/lib/api/client";
import { isMock, mockDelay } from "@/lib/mock";
import { buildMockNetwork } from "./network.mock";
import type { NetworkGraph } from "../types";

export const networkService = {
  async graph(rootId?: string, signal?: AbortSignal): Promise<NetworkGraph> {
    if (isMock()) {
      await mockDelay(250, 500);
      return buildMockNetwork();
    }
    const { data } = await api.get<NetworkGraph>("/network/graph", { params: { rootId }, signal });
    return data;
  },
};
