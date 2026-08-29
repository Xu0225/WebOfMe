"use client";

import { useEffect } from "react";
import { Markdown } from "@tiptap/markdown";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

type RichMarkdownEditorProps = {
  value: string;
  onChange: (markdown: string) => void;
  disabled?: boolean;
};

export function RichMarkdownEditor({ value, onChange, disabled = false }: RichMarkdownEditorProps) {
  const editor = useEditor({
    immediatelyRender: false,
    editable: !disabled,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: { openOnClick: false, autolink: true, linkOnPaste: true },
      }),
      Markdown.configure({ indentation: { style: "space", size: 2 } }),
    ],
    content: value,
    contentType: "markdown",
    editorProps: {
      attributes: {
        class: "rich-markdown-surface",
        "aria-label": "日记正文编辑器",
        spellcheck: "true",
      },
    },
    onUpdate: ({ editor: currentEditor }) => onChange(currentEditor.getMarkdown()),
  });

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(!disabled);
  }, [disabled, editor]);

  useEffect(() => {
    if (!editor || editor.getMarkdown() === value) return;
    editor.commands.setContent(value, { contentType: "markdown", emitUpdate: false });
  }, [editor, value]);

  function setLink() {
    if (!editor) return;
    const current = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("输入链接地址", current || "https://");
    if (url === null) return;
    if (!url.trim()) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
  }

  if (!editor) return <div className="rich-markdown-loading">正在加载编辑器…</div>;

  return (
    <div className={disabled ? "rich-markdown-editor disabled" : "rich-markdown-editor"}>
      <div className="rich-markdown-toolbar" role="toolbar" aria-label="文字格式">
        <select
          aria-label="段落样式"
          value={editor.isActive("heading", { level: 1 }) ? "h1" : editor.isActive("heading", { level: 2 }) ? "h2" : editor.isActive("heading", { level: 3 }) ? "h3" : "p"}
          onChange={(event) => {
            const style = event.target.value;
            if (style === "p") editor.chain().focus().setParagraph().run();
            else editor.chain().focus().setHeading({ level: Number(style.slice(1)) as 1 | 2 | 3 }).run();
          }}
          disabled={disabled}
        >
          <option value="p">正文</option>
          <option value="h1">一级标题</option>
          <option value="h2">二级标题</option>
          <option value="h3">三级标题</option>
        </select>
        <span className="rich-toolbar-divider" aria-hidden="true" />
        <button className={editor.isActive("bold") ? "active" : ""} type="button" title="加粗 Ctrl+B" aria-label="加粗" onClick={() => editor.chain().focus().toggleBold().run()} disabled={disabled}><b>B</b></button>
        <button className={editor.isActive("italic") ? "active" : ""} type="button" title="斜体 Ctrl+I" aria-label="斜体" onClick={() => editor.chain().focus().toggleItalic().run()} disabled={disabled}><i>I</i></button>
        <button className={editor.isActive("strike") ? "active" : ""} type="button" title="删除线" aria-label="删除线" onClick={() => editor.chain().focus().toggleStrike().run()} disabled={disabled}><s>S</s></button>
        <button className={editor.isActive("code") ? "active" : ""} type="button" title="行内代码" aria-label="行内代码" onClick={() => editor.chain().focus().toggleCode().run()} disabled={disabled}>{"<>"}</button>
        <span className="rich-toolbar-divider" aria-hidden="true" />
        <button className={editor.isActive("bulletList") ? "active" : ""} type="button" title="无序列表" aria-label="无序列表" onClick={() => editor.chain().focus().toggleBulletList().run()} disabled={disabled}>• 列表</button>
        <button className={editor.isActive("orderedList") ? "active" : ""} type="button" title="有序列表" aria-label="有序列表" onClick={() => editor.chain().focus().toggleOrderedList().run()} disabled={disabled}>1. 列表</button>
        <button className={editor.isActive("blockquote") ? "active" : ""} type="button" title="引用" aria-label="引用" onClick={() => editor.chain().focus().toggleBlockquote().run()} disabled={disabled}>❝</button>
        <button className={editor.isActive("codeBlock") ? "active" : ""} type="button" title="代码块" aria-label="代码块" onClick={() => editor.chain().focus().toggleCodeBlock().run()} disabled={disabled}>代码块</button>
        <button className={editor.isActive("link") ? "active" : ""} type="button" title="链接" aria-label="链接" onClick={setLink} disabled={disabled}>链接</button>
        <span className="rich-toolbar-spacer" />
        <button type="button" title="撤销 Ctrl+Z" aria-label="撤销" onClick={() => editor.chain().focus().undo().run()} disabled={disabled || !editor.can().undo()}>↶</button>
        <button type="button" title="重做 Ctrl+Shift+Z" aria-label="重做" onClick={() => editor.chain().focus().redo().run()} disabled={disabled || !editor.can().redo()}>↷</button>
      </div>
      <div className="rich-markdown-hint"><span>在行首输入 <code>## </code> 会直接变成二级标题</span><span><code>- </code> 列表 · <code>&gt; </code> 引用 · <code>``` </code> 代码块</span></div>
      <EditorContent editor={editor} />
      <textarea name="body" value={value} readOnly hidden />
    </div>
  );
}
