import { createContext, useContext } from "react";

/**
 * Counts completed recomputations of the lab (0 = initial render). Components key
 * one-shot highlight animations on it, so motion only follows a real recalculation.
 */
export const RecalcContext = createContext(0);

export const useRecalcVersion = () => useContext(RecalcContext);
