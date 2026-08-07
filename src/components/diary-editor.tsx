"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { autoSaveDiary } from "@/modules/content/actions";

type DiaryDraft = {
  title: string;
  recordedAt: string;
  mood: string;
  tags: string;
  body: string;
};

type SaveState =
  | { kind: "initial" }
  | { kind: "editing" }
  | { kind: "saving" }
  | { kind: "saved"; savedAt: string }
  | { kind: "error"; message: string };

export function DiaryEditor({ initial, entryId, disabled = false }: { initial: DiaryDraft; entryId?: string; disabled?: boolean }) {
  const [draft, setDraft] = useState(initial);
  const [mode, setMode] = useState<"write" | "split" | "preview">("write");
  const [saveState, setSaveState] = useState<SaveState>({ kind: "initial" });
  const [pending, startTransition] = useTransition();
  const latestRef = useRef(draft);
  const lastSavedRef = useRef(JSON.stringify(initial));
  const dirtyRef = useRef(false);

  useEffect(() => {
    latestRef.current = draft;
  }, [draft]);

  const save = useCallback((snapshot: DiaryDraft) => {
    if (!entryId || disabled) return;
    const serialized = JSON.stringify(snapshot);
    setSaveState({ kind: "saving" });
    startTransition(async () => {
      try {
        const result = await autoSaveDiary(entryId, snapshot);
        if (!result.ok) {
          setSaveState({ kind: "error", message: result.message });
          return;
        }
        lastSavedRef.current = serialized;
        const isLatest = JSON.stringify(latestRef.current) === serialized;
        dirtyRef.current = !isLatest;
        setSaveState(isLatest ? { kind: "saved", savedAt: result.savedAt } : { kind: "editing" });
      } catch {
        setSaveState({ kind: "error", message: "网络连接中断，内容仍保留在当前页面，请点击重试。" });
      }
    });
  }, [disabled, entryId]);

  useEffect(() => {
    if (!entryId || disabled) return;
    const serialized = JSON.stringify(draft);
    if (serialized === lastSavedRef.current) return;
    const timer = window.setTimeout(() => save(draft), 1200);
    return () => window.clearTimeout(timer);
  }, [disabled, draft, entryId, save]);

  useEffect(() => {
    function warnBeforeLeave(event: BeforeUnloadEvent) {
      if (!dirtyRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", warnBeforeLeave);
    return () => window.removeEventListener("beforeunload", warnBeforeLeave);
  }, []);

  function change<Key extends keyof DiaryDraft>(key: Key, value: DiaryDraft[Key]) {
    setDraft((current) => ({ ...current, [key]: value }));
    dirtyRef.current = true;
    setSaveState({ kind: "editing" });
  }

  const saveText = !entryId
    ? "首次保存后开启自动保存"
    : saveState.kind === "editing"
      ? "正在编辑"
      : saveState.kind === "saving" || pending
        ? "正在保存…"
        : saveState.kind === "saved"
          ? `已保存 ${new Date(saveState.savedAt).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })}`
          : saveState.kind === "error"
            ? saveState.message
            : "修改后将自动保存";

  return <>
    <div className="diary-editor-toolbar">
      <div className="editor-modes" aria-label="编辑器显示模式">
        <button className={mode === "write" ? "active" : ""} type="button" onClick={() => setMode("write")}>编辑</button>
        <button className={mode === "split" ? "active" : ""} type="button" onClick={() => setMode("split")}>分栏</button>
        <button className={mode === "preview" ? "active" : ""} type="button" onClick={() => setMode("preview")}>预览</button>
      </div>
      <div className={`autosave-state ${saveState.kind}`} aria-live="polite">
        <span>{saveText}</span>
        {saveState.kind === "error" ? <button type="button" onClick={() => save(latestRef.current)}>重试</button> : null}
      </div>
    </div>
    <label htmlFor="title">标题</label>
    <input id="title" name="title" value={draft.title} onChange={(event) => change("title", event.target.value)} maxLength={160} required disabled={disabled} />
    <div className="field-grid">
      <label>记录时间<input name="recordedAt" type="datetime-local" value={draft.recordedAt} onChange={(event) => change("recordedAt", event.target.value)} disabled={disabled} /></label>
      <label>心情（可选）<input name="mood" value={draft.mood} onChange={(event) => change("mood", event.target.value)} maxLength={32} placeholder="例如：平静" disabled={disabled} /></label>
    </div>
    <label htmlFor="tags">标签</label>
    <input id="tags" name="tags" value={draft.tags} onChange={(event) => change("tags", event.target.value)} maxLength={1000} placeholder="生活，学习，灵感" disabled={disabled} />
    <div className={`markdown-editor mode-${mode}`}>
      {mode !== "preview" ? <div className="markdown-input"><label htmlFor="body">正文（Markdown）</label><textarea id="body" name="body" rows={18} value={draft.body} onChange={(event) => change("body", event.target.value)} onKeyDown={(event) => { if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") { event.preventDefault(); save(latestRef.current); } }} placeholder="记录此刻的想法…支持标题、列表、引用、链接和代码块。" disabled={disabled} /></div> : <input type="hidden" name="body" value={draft.body} />}
      {mode !== "write" ? <div className="markdown-preview"><span>预览</span>{draft.body.trim() ? <ReactMarkdown remarkPlugins={[remarkGfm]}>{draft.body}</ReactMarkdown> : <p className="markdown-empty">开始输入后，这里会显示 Markdown 预览。</p>}</div> : null}
    </div>
  </>;
}
