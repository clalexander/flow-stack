import {
  NavigationStackProvider,
  NavigationStackScreen,
  NavigationStackViewport,
  useNavigationEntry,
  useNavigationStack,
} from 'flow-stack';
import type { NavigationParams, NavigationScreenRenderProps } from 'flow-stack';
import { createContext, useContext, useId, useMemo, useState } from 'react';

interface Answers {
  name: string;
  topics: readonly string[];
}

const NO_ANSWERS: Answers = { name: '', topics: [] };

// The done screen carries a copy of the answers in its own params.
interface DoneParams extends NavigationParams, Answers {}

const TOPICS = ['Design', 'Engineering', 'Product', 'Research'];

// The routes the progress bar counts, in order. Finishing replaces them with the done screen.
const STEPS = ['welcome', 'profile', 'topics'];

interface OnboardingState {
  answers: Answers;
  update: (changes: Partial<Answers>) => void;
}

// Answers live above the stack: a step unmounts when the user goes back past it, and its
// answers must still be there when they return.
const OnboardingContext = createContext<OnboardingState | null>(null);

function useOnboarding(): OnboardingState {
  const state = useContext(OnboardingContext);
  if (!state) {
    throw new Error('useOnboarding must be used inside OnboardingContext.');
  }
  return state;
}

function WelcomeStep() {
  const nav = useNavigationStack();

  return (
    <div className="demo-screen">
      <p className="demo-title">Welcome aboard</p>
      <p>Two quick questions and your workspace is ready.</p>
      <button type="button" onClick={() => nav.push('profile')}>
        Get started
      </button>
    </div>
  );
}

function ProfileStep() {
  const nav = useNavigationStack();
  const { answers, update } = useOnboarding();
  const nameId = useId();

  return (
    <div className="demo-screen" data-tone="1">
      <p className="demo-title">What should we call you?</p>
      <div className="demo-field">
        <label htmlFor={nameId}>Name</label>
        <input
          id={nameId}
          autoComplete="given-name"
          value={answers.name}
          onChange={(event) => {
            update({ name: event.target.value });
          }}
        />
      </div>
      <div className="demo-actions">
        <button
          type="button"
          className="demo-secondary"
          onClick={() => nav.pop()}
        >
          Back
        </button>
        <button
          type="button"
          disabled={answers.name.trim() === ''}
          onClick={() => nav.push('topics')}
        >
          Next
        </button>
      </div>
    </div>
  );
}

function TopicsStep() {
  const nav = useNavigationStack();
  const { answers, update } = useOnboarding();

  function toggle(topic: string, checked: boolean) {
    update({
      topics: checked
        ? [...answers.topics, topic]
        : answers.topics.filter((t) => t !== topic),
    });
  }

  function finish() {
    const done: DoneParams = {
      name: answers.name.trim(),
      topics: answers.topics,
    };
    // reset replaces the whole stack, so Back cannot return into a finished flow.
    nav.reset([{ name: 'done', params: done }], { transition: 'fade-scale' });
  }

  return (
    <div className="demo-screen" data-tone="2">
      <fieldset className="demo-fieldset">
        <legend className="demo-title">What do you work on?</legend>
        {TOPICS.map((topic) => (
          <label key={topic} className="demo-check">
            <input
              type="checkbox"
              checked={answers.topics.includes(topic)}
              onChange={(event) => {
                toggle(topic, event.target.checked);
              }}
            />
            {topic}
          </label>
        ))}
      </fieldset>
      <div className="demo-actions">
        <button
          type="button"
          className="demo-secondary"
          onClick={() => nav.pop()}
        >
          Back
        </button>
        <button type="button" onClick={finish}>
          Finish
        </button>
      </div>
    </div>
  );
}

// Reads the answers from its own params, which stay the same while it animates out after
// "Start over" clears the answers.
function DoneScreen({ params }: NavigationScreenRenderProps<DoneParams>) {
  const nav = useNavigationStack();
  const { update } = useOnboarding();

  return (
    <div className="demo-screen">
      <p className="demo-title">You’re all set, {params.name}</p>
      <p>
        {params.topics.length > 0
          ? `We’ll start you with ${params.topics.join(', ')}.`
          : 'You can pick topics later in settings.'}
      </p>
      <button
        type="button"
        className="demo-secondary"
        onClick={() => {
          update(NO_ANSWERS);
          nav.reset([{ name: 'welcome' }], { direction: 'backward' });
        }}
      >
        Start over
      </button>
    </div>
  );
}

// Outside the viewport, so it stays in place while steps slide beneath it.
function Progress() {
  const { routeName } = useNavigationEntry();
  const step = STEPS.indexOf(routeName ?? '') + 1;

  return (
    <div className="demo-toolbar">
      <span>{step > 0 ? `Step ${step} of ${STEPS.length}` : 'Complete'}</span>
      <progress
        className="demo-progress"
        aria-label="Onboarding progress"
        max={STEPS.length}
        value={step > 0 ? step : STEPS.length}
      />
    </div>
  );
}

export function OnboardingDemo() {
  const [answers, setAnswers] = useState(NO_ANSWERS);

  const onboarding = useMemo<OnboardingState>(
    () => ({
      answers,
      update: (changes) => {
        setAnswers((current) => ({ ...current, ...changes }));
      },
    }),
    [answers],
  );

  return (
    <OnboardingContext.Provider value={onboarding}>
      <div className="demo-frame demo-frame--panel">
        <NavigationStackProvider
          id="onboarding"
          initialRoute={{ name: 'welcome' }}
        >
          <NavigationStackScreen name="welcome" component={WelcomeStep} />
          <NavigationStackScreen name="profile" component={ProfileStep} />
          <NavigationStackScreen name="topics" component={TopicsStep} />
          <NavigationStackScreen name="done" component={DoneScreen} />
          <Progress />
          <div className="demo-viewport">
            {/* TODO(#128): drop autoFocus={false} once the viewport stops focusing on first
                render; until then an embedded stack scrolls the page to itself on load. */}
            <NavigationStackViewport ariaLabel="Onboarding" autoFocus={false} />
          </div>
        </NavigationStackProvider>
      </div>
    </OnboardingContext.Provider>
  );
}
