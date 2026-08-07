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

const localDraftKey = "webofxu-new-diary-draft";

export function DiaryEditor({ initial, entryId, disabled = false }: { initial: DiaryDraft; entryId?: string; disabled?: boolean }) {
  const [draft, setDraft] = useState(initial);
  const [mode, setMode] = useState<"write" | "split" | "preview">("write");
  const [saveState, setSaveState] = useState<SaveState>({ kind: "initial" });
  const [localDraftState, setLocalDraftState] = useState<"initial" | "editing" | "saved" | "empty">("initial");
  const [pending, startTransition] = useTransition();
  const latestRef = useRef(draft);
  const lastSavedRef = useRef(JSON.stringify(initial));
  const dirtyRef = useRef(false);
  const locallyEditedRef = useRef(false);
  const toolbarRef = useRef<HTMLDivElement>(null);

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
    if (entryId || disabled || !locallyEditedRef.current) return;
    const timer = window.setTimeout(() => {
      window.localStorage.setItem(localDraftKey, JSON.stringify(draft));
      setLocalDraftState("saved");
    }, 500);
    return () => window.clearTimeout(timer);
  }, [disabled, draft, entryId]);

  useEffect(() => {
    if (entryId) return;
    const form = toolbarRef.current?.closest("form");
    if (!form) return;
    const clearDraft = () => window.localStorage.removeItem(localDraftKey);
    form.addEventListener("submit", clearDraft);
    return () => form.removeEventListener("submit", clearDraft);
  }, [entryId]);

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
    locallyEditedRef.current = true;
    if (!entryId) setLocalDraftState("editing");
    setSaveState({ kind: "editing" });
  }

  function restoreLocalDraft() {
    try {
      const stored = JSON.parse(window.localStorage.getItem(localDraftKey) ?? "null") as Partial<DiaryDraft> | null;
      if (!stored || typeof stored.title !== "string" || typeof stored.body !== "string" || typeof stored.recordedAt !== "string" || typeof stored.mood !== "string" || typeof stored.tags !== "string") {
        setLocalDraftState("empty");
        return;
      }
      setDraft(stored as DiaryDraft);
      locallyEditedRef.current = true;
      dirtyRef.current = true;
      setLocalDraftState("saved");
    } catch {
      setLocalDraftState("empty");
    }
  }

  function clearLocalDraft() {
    window.localStorage.removeItem(localDraftKey);
    setLocalDraftState("empty");
  }

  const saveText = !entryId
    ? localDraftState === "editing" ? "正在保存到此设备…" : localDraftState === "saved" ? "草稿已保存在此设备" : localDraftState === "empty" ? "没有可恢复的本机草稿" : "首次提交后开启云端自动保存"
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
    <div className="diary-editor-toolbar" ref={toolbarRef}>
      <div className="editor-modes" aria-label="编辑器显示模式">
        <button className={mode === "write" ? "active" : ""} type="button" onClick={() => setMode("write")}>编辑</button>
        <button className={mode === "split" ? "active" : ""} type="button" onClick={() => setMode("split")}>分栏</button>
        <button className={mode === "preview" ? "active" : ""} type="button" onClick={() => setMode("preview")}>预览</button>
      </div>
      <div className={`autosave-state ${saveState.kind}`} aria-live="polite">
        <span>{saveText}</span>
        {saveState.kind === "error" ? <button type="button" onClick={() => save(latestRef.current)}>重试</button> : null}
      </div>
      {!entryId ? <div className="local-draft-actions"><button type="button" onClick={restoreLocalDraft}>恢复本机草稿</button><button type="button" onClick={clearLocalDraft}>清除</button></div> : null}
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
