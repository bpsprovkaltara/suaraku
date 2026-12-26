"use client";

import { useState } from "react";
import { Button } from "@/presentation/components/ui/button";
import type { Role } from "@/core/entities/enums";
import { StaggerItem, StaggerList } from "@/presentation/components/fade-in";
import { Icon } from "@/presentation/components/icon";
import { SwitchReveal } from "@/presentation/components/switch-reveal";
import { REVEAL } from "@/presentation/lib/motion-classes";
import { topicsForRole, type WalkthroughTopic } from "./walkthrough-data";

const LS_KEY = "kb-walkthrough-done";

function readDone(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    return [];
  }
}

function writeDone(ids: string[]): void {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage errors (e.g. private mode)
  }
}

// ---- Topic card grid ----

function TopicCard({
  topic,
  done,
  onClick,
}: {
  topic: WalkthroughTopic;
  done: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`t-kbcard${done ? " is-done" : ""}`}
      onClick={onClick}
    >
      <div className="t-kbcard__top">
        <span className="t-kbcard__ico">
          <Icon name={topic.icon} size={22} />
        </span>
        {done && (
          <span className="t-kbcard__check" aria-label="Selesai">
            <Icon name="checkCircle" size={16} />
          </span>
        )}
      </div>
      <h3 className="t-kbcard__title">{topic.title}</h3>
      <p className="t-kbcard__sum">{topic.summary}</p>
      <div className="t-kbcard__foot">
        <span className="t-kbcard__badge">{topic.steps.length} langkah</span>
        <Icon name="chevronRight" size={14} />
      </div>
    </button>
  );
}

// ---- Step guide ----

function StepGuide({
  topic,
  onBack,
  onComplete,
}: {
  topic: WalkthroughTopic;
  onBack: () => void;
  onComplete: () => void;
}) {
  const [step, setStep] = useState(0);
  const totalSteps = topic.steps.length;
  const current = topic.steps[step];
  const isLast = step === totalSteps - 1;

  return (
    <div className={REVEAL}>
      <button type="button" className="t-back" onClick={onBack}>
        <Icon name="arrowLeft" size={16} /> Semua topik
      </button>

      <div className="t-pagehead">
        <h1>{topic.title}</h1>
        <p>{topic.summary}</p>
      </div>

      {/* Stepper indicator */}
      <div className="t-steps" style={{ marginBottom: 28 }}>
        {topic.steps.map((s, i) => (
          <div key={s.title} style={{ display: "contents" }}>
            <div
              className={`t-step${
                i === step ? " is-active" : i < step ? " is-done" : ""
              }`}
            >
              <span className="t-step__num">
                {i < step ? <Icon name="check" size={14} /> : i + 1}
              </span>
            </div>
            {i < totalSteps - 1 && (
              <span
                className={`t-step__line${i < step ? " is-done" : ""}`}
              />
            )}
          </div>
        ))}
      </div>

      {/* Step content */}
      <div className="t-panel" style={{ padding: "22px 24px", marginBottom: 22 }}>
        <SwitchReveal switchKey={step}>
          <div className="t-eyebrow" style={{ marginBottom: 8 }}>
            Langkah {step + 1} dari {totalSteps}
          </div>
          <h2
            style={{
              fontSize: 18,
              fontWeight: 700,
              color: "hsl(var(--content-primary))",
              margin: "0 0 12px",
            }}
          >
            {current.title}
          </h2>
          <p
            style={{
              fontSize: 14.5,
              lineHeight: 1.65,
              color: "hsl(var(--content-secondary))",
              margin: 0,
            }}
          >
            {current.body}
          </p>
          {current.tip && (
            <div className="t-kbnote" style={{ marginTop: 16 }}>
              <Icon name="helpCircle" size={15} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{current.tip}</span>
            </div>
          )}
        </SwitchReveal>
      </div>

      {/* Navigation */}
      <div className="t-wizard__foot">
        <Button
          type="button"
          variant="ghost"
          disabled={step === 0}
          onClick={() => setStep((s) => s - 1)}
        >
          <Icon name="chevronLeft" size={16} /> Kembali
        </Button>
        {isLast ? (
          <Button type="button" onClick={onComplete}>
            <Icon name="checkCircle" size={16} /> Selesai
          </Button>
        ) : (
          <Button type="button" onClick={() => setStep((s) => s + 1)}>
            Lanjut <Icon name="chevronRight" size={16} />
          </Button>
        )}
      </div>
    </div>
  );
}

// ---- Main Walkthrough component ----

export function Walkthrough({ role }: { role: Role }) {
  const topics = topicsForRole(role);
  const [activeTopicId, setActiveTopicId] = useState<string | null>(null);
  // Lazy initializer: readDone() guards SSR with typeof window check
  const [doneIds, setDoneIds] = useState<string[]>(readDone);

  function openTopic(id: string) {
    setActiveTopicId(id);
  }

  function closeTopic() {
    setActiveTopicId(null);
  }

  function completeTopic(topic: WalkthroughTopic) {
    const next = doneIds.includes(topic.id)
      ? doneIds
      : [...doneIds, topic.id];
    setDoneIds(next);
    writeDone(next);
    setActiveTopicId(null);
  }

  const activeTopic: WalkthroughTopic | undefined = topics.find(
    (t) => t.id === activeTopicId,
  );

  if (activeTopic) {
    return (
      <StepGuide
        topic={activeTopic}
        onBack={closeTopic}
        onComplete={() => completeTopic(activeTopic)}
      />
    );
  }

  if (topics.length === 0) {
    return (
      <div className="t-empty">
        <Icon name="book" size={40} style={{ opacity: 0.3, marginBottom: 12 }} />
        <p>Tidak ada panduan tersedia untuk peran Anda saat ini.</p>
      </div>
    );
  }

  return (
    <div>
      <StaggerList className="t-kbgrid">
        {topics.map((topic) => (
          <StaggerItem key={topic.id}>
            <TopicCard
              topic={topic}
              done={doneIds.includes(topic.id)}
              onClick={() => openTopic(topic.id)}
            />
          </StaggerItem>
        ))}
      </StaggerList>
    </div>
  );
}
