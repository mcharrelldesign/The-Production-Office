import type { ConceptState } from "./vocabulary";

/**
 * Concept decisions. 'proposed' is where generation puts a concept; once decided it
 * never goes back (the database refuses it too). Any decided state can change its mind.
 */
const MOVES: Record<ConceptState, readonly ConceptState[]> = {
  proposed: ["shortlisted", "marinating", "rejected"],
  shortlisted: ["marinating", "rejected"],
  marinating: ["shortlisted", "rejected"],
  rejected: ["shortlisted", "marinating"],
};

export function canMoveConcept(from: ConceptState, to: ConceptState): boolean {
  return MOVES[from].includes(to);
}

export function conceptMoves(from: ConceptState): readonly ConceptState[] {
  return MOVES[from];
}
