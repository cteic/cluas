package ie.cteic.cluas.marking;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
import org.springframework.stereotype.Service;

@Service
public class MarkingService {

    private final MarkingEngine engine;

    public MarkingService(MarkingEngine engine) {
        this.engine = engine;
    }

    public MarkingResponse mark(AnswerKey key, List<MarkingRequest.Student> students) {
        List<MarkingResponse.StudentResult> results = students.stream()
                .map(student -> {
                    List<MarkingEngine.QuestionResult> marked = engine.mark(key, student.answers());
                    int score = marked.stream().mapToInt(MarkingEngine.QuestionResult::marksAwarded).sum();
                    return new MarkingResponse.StudentResult(student.label(), score, marked);
                })
                .toList();

        List<MarkingResponse.QuestionSummary> summaries = IntStream.range(0, key.questions().size())
                .mapToObj(i -> summarise(key.questions().get(i).label(), results.stream()
                        .map(r -> r.results().get(i).verdict())
                        .toList()))
                .toList();

        int totalMarks = key.questions().stream().mapToInt(AnswerKey.Question::marks).sum();
        return new MarkingResponse(key.id(), totalMarks, results, summaries);
    }

    private static MarkingResponse.QuestionSummary summarise(String label, List<Verdict> verdicts) {
        Map<Verdict, Long> counts = verdicts.stream()
                .collect(Collectors.groupingBy(Function.identity(), Collectors.counting()));
        int correct = counts.getOrDefault(Verdict.CORRECT, 0L).intValue();
        int nearMisses = counts.getOrDefault(Verdict.NEAR_MISS_FADA, 0L).intValue()
                + counts.getOrDefault(Verdict.NEAR_MISS_SPELLING, 0L).intValue();
        return new MarkingResponse.QuestionSummary(label, correct, nearMisses, counts);
    }
}
