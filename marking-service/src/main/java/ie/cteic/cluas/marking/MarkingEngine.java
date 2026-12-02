package ie.cteic.cluas.marking;

import java.text.Normalizer;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.stream.IntStream;

/**
 * Marks one student's answers against a key. Pure functions with no Spring dependencies,
 * so the rules are tested directly.
 */
public class MarkingEngine {

    /** Answers shorter than this never count as spelling near misses: "bus" and "bás" differ by one letter. */
    static final int MIN_LENGTH_FOR_SPELLING_MATCH = 5;

    public record QuestionResult(String label, String answer, Verdict verdict, int marksAwarded, int marksAvailable) {
    }

    public List<QuestionResult> mark(AnswerKey key, List<String> answers) {
        return IntStream.range(0, key.questions().size())
                .mapToObj(i -> markOne(key.questions().get(i), i < answers.size() ? answers.get(i) : ""))
                .toList();
    }

    QuestionResult markOne(AnswerKey.Question question, String rawAnswer) {
        String answer = rawAnswer == null ? "" : rawAnswer;
        Verdict verdict = verdictFor(answer, question.acceptedAnswers());
        int awarded = verdict == Verdict.CORRECT ? question.marks() : 0;
        return new QuestionResult(question.label(), answer, verdict, awarded, question.marks());
    }

    static Verdict verdictFor(String answer, List<String> accepted) {
        String given = normalise(answer);
        if (given.isEmpty()) {
            return Verdict.BLANK;
        }
        List<String> targets = accepted.stream().map(MarkingEngine::normalise).toList();
        if (targets.contains(given)) {
            return Verdict.CORRECT;
        }
        String givenNoFada = stripFadas(given);
        if (targets.stream().map(MarkingEngine::stripFadas).anyMatch(givenNoFada::equals)) {
            return Verdict.NEAR_MISS_FADA;
        }
        boolean oneLetterOff = given.length() >= MIN_LENGTH_FOR_SPELLING_MATCH
                && targets.stream()
                        .map(target -> distance(stripFadas(target), givenNoFada))
                        .min(Comparator.naturalOrder())
                        .filter(d -> d <= 1)
                        .isPresent();
        return oneLetterOff ? Verdict.NEAR_MISS_SPELLING : Verdict.INCORRECT;
    }

    /** Lower case, trimmed, punctuation removed, runs of spaces collapsed. Keeps fadas. */
    static String normalise(String text) {
        return Normalizer.normalize(text, Normalizer.Form.NFC)
                .toLowerCase(Locale.ROOT)
                .replaceAll("[\\p{Punct}&&[^.]]|\\.(?!\\d)", " ")
                .replaceAll("\\s+", " ")
                .trim();
    }

    static String stripFadas(String text) {
        return Normalizer.normalize(text, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
    }

    /** Levenshtein distance: the fewest single-letter edits that turn one string into the other. */
    static int distance(String a, String b) {
        int[] previous = IntStream.rangeClosed(0, b.length()).toArray();
        for (int i = 1; i <= a.length(); i++) {
            int[] current = new int[b.length() + 1];
            current[0] = i;
            for (int j = 1; j <= b.length(); j++) {
                int substitution = previous[j - 1] + (a.charAt(i - 1) == b.charAt(j - 1) ? 0 : 1);
                current[j] = Math.min(substitution, Math.min(previous[j], current[j - 1]) + 1);
            }
            previous = current;
        }
        return previous[b.length()];
    }
}
