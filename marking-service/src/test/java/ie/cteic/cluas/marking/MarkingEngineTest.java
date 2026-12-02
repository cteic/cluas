package ie.cteic.cluas.marking;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class MarkingEngineTest {

    private final MarkingEngine engine = new MarkingEngine();

    @ParameterizedTest(name = "\"{0}\" against \"{1}\" is {2}")
    @CsvSource({
            "san ospidéal,    san ospidéal,   CORRECT",
            "'  San  Ospidéal. ', san ospidéal, CORRECT",
            "san ospideal,    san ospidéal,   NEAR_MISS_FADA",
            "san ospidal,     san ospidéal,   NEAR_MISS_SPELLING",
            "sa scoil,        san ospidéal,   INCORRECT",
            "'',              san ospidéal,   BLANK",
            "'   ',           san ospidéal,   BLANK",
            "bas,             bus,            INCORRECT",
            "8.00,            8.00,           CORRECT",
    })
    void decidesAVerdict(String answer, String accepted, Verdict expected) {
        assertThat(MarkingEngine.verdictFor(answer, List.of(accepted))).isEqualTo(expected);
    }

    @Test
    void acceptsAnyListedAlternative() {
        assertThat(MarkingEngine.verdictFor("rothar", List.of("rothar nua", "rothar"))).isEqualTo(Verdict.CORRECT);
    }

    @Test
    void awardsMarksOnlyForCorrectAnswers() {
        AnswerKey key = new AnswerKey(1L, "Test", List.of(
                new AnswerKey.Question("Q1", 2, List.of("Dé Sathairn")),
                new AnswerKey.Question("Q2", 3, List.of("rothar"))));

        List<MarkingEngine.QuestionResult> results = engine.mark(key, List.of("De Sathairn", "rothar"));

        assertThat(results).extracting(MarkingEngine.QuestionResult::verdict)
                .containsExactly(Verdict.NEAR_MISS_FADA, Verdict.CORRECT);
        assertThat(results).extracting(MarkingEngine.QuestionResult::marksAwarded).containsExactly(0, 3);
    }

    @Test
    void treatsMissingTrailingAnswersAsBlank() {
        AnswerKey key = new AnswerKey(1L, "Test", List.of(
                new AnswerKey.Question("Q1", 2, List.of("madra")),
                new AnswerKey.Question("Q2", 2, List.of("cat"))));

        assertThat(engine.mark(key, List.of("madra")))
                .extracting(MarkingEngine.QuestionResult::verdict)
                .containsExactly(Verdict.CORRECT, Verdict.BLANK);
    }

    @Test
    void measuresEditDistance() {
        assertThat(MarkingEngine.distance("rothar", "rothar")).isZero();
        assertThat(MarkingEngine.distance("rothar", "rotar")).isEqualTo(1);
        assertThat(MarkingEngine.distance("", "abc")).isEqualTo(3);
    }
}
