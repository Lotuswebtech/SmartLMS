"use client";

import { useEffect, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import StarterKit from "@tiptap/starter-kit";
import { Button } from "@/components/ui/button";
import { publicFilePath } from "@/lib/storage/paths";

export function RichTextEditor({
  value,
  onChange,
  onBlur,
  withImages = false,
  editable = true,
}: {
  value: string;
  onChange: (html: string) => void;
  onBlur?: () => void;
  withImages?: boolean;
  editable?: boolean;
}) {
  const [uploadError, setUploadError] = useState<string | null>(null);
  const editor = useEditor({
    immediatelyRender: false,
    editable,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3, 4] }, link: false }),
      Link.configure({ openOnClick: false, HTMLAttributes: { rel: "noopener noreferrer" } }),
      Image.configure({ allowBase64: false }),
    ],
    content: value,
    editorProps: {
      attributes: {
        class: "min-h-40 rounded-lg border border-input px-3 py-2 outline-none focus-visible:border-ring",
      },
    },
    onUpdate: ({ editor: current }) => onChange(current.getHTML()),
    onBlur: () => onBlur?.(),
  });

  useEffect(() => {
    if (editor && editor.isEditable !== editable) {
      editor.setEditable(editable);
    }
  }, [editor, editable]);

  if (!editor) {
    return <p className="text-sm text-muted-foreground">Loading the editor…</p>;
  }

  async function addImage() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/png,image/jpeg";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) {
        return;
      }
      setUploadError(null);
      const body = new FormData();
      body.set("kind", "cover");
      body.set("file", file);
      const response = await fetch("/api/uploads", { method: "POST", body });
      const payload = (await response.json()) as { key?: string; error?: string };
      if (!response.ok || !payload.key) {
        setUploadError(payload.error ?? "The image could not be uploaded.");
        return;
      }
      editor?.chain().focus().setImage({ src: publicFilePath(payload.key), alt: "" }).run();
    };
    input.click();
  }

  return (
    <div className="flex flex-col gap-2">
      {editable ? (
        <div className="flex flex-wrap gap-1">
          <ToolbarButton label="Heading" onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} />
          <ToolbarButton label="Bold" onClick={() => editor.chain().focus().toggleBold().run()} />
          <ToolbarButton label="Italic" onClick={() => editor.chain().focus().toggleItalic().run()} />
          <ToolbarButton label="List" onClick={() => editor.chain().focus().toggleBulletList().run()} />
          <ToolbarButton label="Quote" onClick={() => editor.chain().focus().toggleBlockquote().run()} />
          <ToolbarButton
            label="Link"
            onClick={() => {
              const previous = editor.getAttributes("link").href as string | undefined;
              const href = window.prompt("Link address", previous ?? "https://");
              if (href === null) {
                return;
              }
              if (href === "") {
                editor.chain().focus().unsetLink().run();
                return;
              }
              editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
            }}
          />
          {withImages ? <ToolbarButton label="Image" onClick={() => void addImage()} /> : null}
        </div>
      ) : null}
      <EditorContent editor={editor} />
      {uploadError ? (
        <p role="alert" className="text-sm text-destructive">
          {uploadError}
        </p>
      ) : null}
    </div>
  );
}

function ToolbarButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button type="button" variant="outline" size="sm" onClick={onClick}>
      {label}
    </Button>
  );
}
