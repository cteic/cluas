package ie.cteic.cluas.marking;

public enum Verdict {
    /** Matches an accepted answer once case, spacing and punctuation are ignored. */
    CORRECT,
    /** Matches only when fadas are ignored. The teacher decides. */
    NEAR_MISS_FADA,
    /** One letter away from an accepted answer. The teacher decides. */
    NEAR_MISS_SPELLING,
    INCORRECT,
    BLANK
}
