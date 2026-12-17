"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Placeholder from "@tiptap/extension-placeholder";
import { useEffect } from "react";
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  List,
  ListOrdered,
  Heading1,
  Heading2,
  Heading3,
  Undo2,
  Redo2,
  Pilcrow,
} from "lucide-react";

interface RichTextEditorProps {
  content: string;
  editable: boolean;
  onChange: (html: string) => void;
}

export default function RichTextEditor({
  content,
  editable,
  onChange,
}: RichTextEditorProps) {
  const editor = useEditor({
    immediatelyRender: false,
    editable,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Underline,
      Placeholder.configure({
        placeholder: "Start typing your notes and ideas...",
      }),
    ],
    content,
    onUpdate: ({ editor: e }) => {
      onChange(e.getHTML());
    },
  });

  useEffect(() => {
    if (editor && editor.isEditable !== editable) {
      editor.setEditable(editable);
    }
  }, [editor, editable]);

  if (!editor) {
    return (
      <div className="min-h-[460px] p-8 text-sm text-[#8C7A66]">
        Loading editor...
      </div>
    );
  }

  const btn = (active: boolean) =>
    `rounded-lg p-2 text-sm transition ${
      active
        ? "bg-[#3B2F23] text-[#F7F1E5] shadow-xs"
        : "text-[#4A3B2C] hover:bg-[#E4D6C1]"
    }`;

  return (
    <div className="overflow-hidden rounded-b-2xl bg-[#F7F1E5]">
      {editable && (
        <div className="sticky top-0 z-10 flex flex-wrap items-center justify-center gap-1 border-b border-[#DFD3C1] bg-[#EFE9DE]/95 px-4 py-2.5 backdrop-blur-xs">
          <button
            type="button"
            onClick={() => editor.chain().focus().setParagraph().run()}
            className={btn(editor.isActive("paragraph"))}
            title="Normal text"
          >
            <Pilcrow className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() =>
              editor.chain().focus().toggleHeading({ level: 1 }).run()
            }
            className={btn(editor.isActive("heading", { level: 1 }))}
            title="Heading 1 (Centered Title)"
          >
            <Heading1 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() =>
              editor.chain().focus().toggleHeading({ level: 2 }).run()
            }
            className={btn(editor.isActive("heading", { level: 2 }))}
            title="Heading 2 (Tan Section Block)"
          >
            <Heading2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() =>
              editor.chain().focus().toggleHeading({ level: 3 }).run()
            }
            className={btn(editor.isActive("heading", { level: 3 }))}
            title="Heading 3 (Subheading Block)"
          >
            <Heading3 className="h-4 w-4" />
          </button>

          <div className="mx-1.5 h-5 w-px bg-[#D4C5B0]" />

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBold().run()}
            className={btn(editor.isActive("bold"))}
            title="Bold (Ctrl+B)"
          >
            <Bold className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleItalic().run()}
            className={btn(editor.isActive("italic"))}
            title="Italic (Ctrl+I)"
          >
            <Italic className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            className={btn(editor.isActive("underline"))}
            title="Underline (Ctrl+U)"
          >
            <UnderlineIcon className="h-4 w-4" />
          </button>

          <div className="mx-1.5 h-5 w-px bg-[#D4C5B0]" />

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            className={btn(editor.isActive("bulletList"))}
            title="Bulleted list"
          >
            <List className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            className={btn(editor.isActive("orderedList"))}
            title="Numbered list"
          >
            <ListOrdered className="h-4 w-4" />
          </button>

          <div className="mx-1.5 h-5 w-px bg-[#D4C5B0]" />

          <button
            type="button"
            onClick={() => editor.chain().focus().undo().run()}
            disabled={!editor.can().undo()}
            className="rounded-lg p-2 text-[#4A3B2C] hover:bg-[#E4D6C1] disabled:opacity-35"
            title="Undo"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().redo().run()}
            disabled={!editor.can().redo()}
            className="rounded-lg p-2 text-[#4A3B2C] hover:bg-[#E4D6C1] disabled:opacity-35"
            title="Redo"
          >
            <Redo2 className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="mx-auto max-w-3xl px-6 py-8 sm:px-10 sm:py-10">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}