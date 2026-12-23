import { For, Show, createSignal } from "solid-js";
import type { JSX } from "@solidjs/web";

export interface QuizOption {
  id: string;
  text: string;
}

export interface QuizCardProps {
  id?: string;
  number?: string;
  prompt: string;
  answer: string;
  answerLabel?: string;
  options: QuizOption[];
  answerNote?: string;
  review?: boolean;
  children?: JSX.Element;
}

export default function QuizCard(props: QuizCardProps) {
  const [selected, setSelected] = createSignal<string>();
  const answer = () => props.answer.trim().toUpperCase();
  const answered = () => selected() !== undefined;
  const isCorrect = () => answered() && selected() === answer();

  return (
    <section
      class={[
        "quiz-card",
        {
          answered: answered(),
          "answered-correct": isCorrect(),
          "answered-incorrect": answered() && !isCorrect(),
        },
      ]}
      id={props.id}
    >
      <div class="quiz-header">
        <span>自测题 · Self-Check</span>
        <span class="quiz-status">
          {!answered() ? "未作答" : isCorrect() ? "验证通过" : "答案有误"}
        </span>
      </div>
      <p class="question-title">
        <Show when={props.number}><strong>{props.number}</strong></Show>
        <span innerHTML={props.prompt} />
      </p>
      <div class="quiz-options">
        <For each={props.options}>
          {(option) => {
            const optionId = option.id.toUpperCase();
            return (
              <button
                type="button"
                class={[
                  "quiz-option",
                  {
                    correct: answered() && optionId === answer(),
                    incorrect: answered() && selected() === optionId && optionId !== answer(),
                    muted: answered() && selected() !== optionId && optionId !== answer(),
                  },
                ]}
                disabled={answered()}
                onClick={() => setSelected(optionId)}
              >
                <span class="quiz-option-letter">{optionId}</span>
                <span innerHTML={option.text} />
              </button>
            );
          }}
        </For>
      </div>
      <div class="quiz-explanation" aria-live="polite">
        <p>
          <strong class="quiz-answer">
            参考答案：{props.answerLabel ?? answer()}{props.review ? "（需人工复核）" : ""}
          </strong>
        </p>
        <Show when={props.answerNote}>{(note) => <p innerHTML={note()} />}</Show>
        {props.children}
      </div>
    </section>
  );
}
