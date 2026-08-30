"use client";

import { FormEvent, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type Source = { title: string; href: string };
type Message = { role: "user" | "assistant"; text: string; sources?: Source[] };
const suggestions = ["介绍一下你的工作和教育经历", "你最熟悉哪些技术？", "介绍一下代表项目"];

function normalizeAnswerMarkdown(text: string) {
  return text
    .replace(/([：；。])\s+-\s+(?=\*\*)/g, "$1\n\n- ")
    .replace(/[ \t]+-\s+(?=\*\*)/g, "\n- ");
}

export function AskClient({ ownerName }: { ownerName: string }) {
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [messages, setMessages] = useState<Message[]>([{ role: "assistant", text: `你好。我可以根据已公开的资料介绍${ownerName}的经历、技能和项目。你想从哪里开始？` }]);

  async function ask(question: string) {
    const clean = question.trim();
    if (!clean || pending) return;
    setInput("");
    setPending(true);
    setMessages((items) => [...items, { role: "user", text: clean }, { role: "assistant", text: "正在检索公开资料…" }]);
    try {
      const response = await fetch("/api/ask", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: clean }) });
      const data = await response.json() as { answer?: string; sources?: Source[]; error?: string };
      setMessages((items) => [...items.slice(0, -1), { role: "assistant", text: data.answer ?? data.error ?? "暂时无法回答。", sources: data.sources }]);
    } catch {
      setMessages((items) => [...items.slice(0, -1), { role: "assistant", text: "网络请求暂时失败，请稍后再试。" }]);
    } finally {
      setPending(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void ask(input);
  }

  return <>
    <div className="suggestions">
      {suggestions.map((question) => <button key={question} onClick={() => void ask(question)} disabled={pending}>{question}</button>)}
    </div>
    <section className="chat">
      <div className="messages">
        {messages.map((message, index) => <div key={`${index}-${message.role}`} className={`message ${message.role}`}>
          {message.role === "assistant" ? <span aria-hidden="true">X</span> : null}
          <div className="message-bubble">
            {message.role === "assistant"
              ? <div className="message-prose"><ReactMarkdown remarkPlugins={[remarkGfm]}>{normalizeAnswerMarkdown(message.text)}</ReactMarkdown></div>
              : <p>{message.text}</p>}
            {message.sources?.length ? <div className="source-links">{message.sources.map((source) => <a key={source.href} href={source.href}>↗ 来源 · {source.title}</a>)}</div> : null}
          </div>
        </div>)}
      </div>
      <form onSubmit={submit}>
        <input value={input} onChange={(event) => setInput(event.target.value)} placeholder="输入一个关于我的问题…" aria-label="向 AI 提问" disabled={pending} />
        <button aria-label="发送" disabled={pending}>↑</button>
      </form>
    </section>
  </>;
}
