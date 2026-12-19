"use client";

import { useState } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  type DragEndEvent,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { deleteCategoryAction, reorderCategoriesAction, saveCategoryAction } from "@/lib/admin/category-actions";
import { slugify } from "@/lib/domain/slug";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  description: string;
  courseCount: number;
};

export function CategoryManager({ categories }: { categories: CategoryRow[] }) {
  const [rows, setRows] = useState(categories);
  const [error, setError] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  async function onDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) {
      return;
    }
    const oldIndex = rows.findIndex((row) => row.id === active.id);
    const newIndex = rows.findIndex((row) => row.id === over.id);
    const next = arrayMove(rows, oldIndex, newIndex);
    setRows(next);
    const result = await reorderCategoriesAction({ ids: next.map((row) => row.id) });
    if (result.error) {
      setError(result.error);
      setRows(rows);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <NewCategory
        onCreated={(row) => {
          setRows((current) => [...current, row]);
        }}
      />
      {rows.length === 0 ? <p>No categories yet.</p> : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={rows.map((row) => row.id)} strategy={verticalListSortingStrategy}>
          <ul className="flex flex-col gap-3">
            {rows.map((row) => (
              <CategoryItem
                key={row.id}
                category={row}
                onDeleted={() => setRows((current) => current.filter((item) => item.id !== row.id))}
              />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
    </div>
  );
}

function NewCategory({ onCreated }: { onCreated: (row: CategoryRow) => void }) {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const nextSlug = slug || slugify(name);
    const result = await saveCategoryAction({ name, slug: nextSlug, description });
    setPending(false);
    if (result.error || !result.id) {
      setError(result.error ?? "The category could not be saved.");
      return;
    }
    onCreated({
      id: result.id,
      name,
      slug: nextSlug,
      description,
      courseCount: 0,
    });
    setName("");
    setSlug("");
    setSlugEdited(false);
    setDescription("");
  }

  return (
    <form className="flex flex-col gap-3 rounded-lg border p-4" onSubmit={onSubmit}>
      <h2 className="text-lg font-medium">New category</h2>
      <label className="flex flex-col gap-1 text-sm">
        Name
        <Input
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            if (!slugEdited) {
              setSlug(slugify(event.target.value));
            }
          }}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Address
        <Input
          value={slug}
          onChange={(event) => {
            setSlugEdited(true);
            setSlug(event.target.value);
          }}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Description
        <Textarea value={description} onChange={(event) => setDescription(event.target.value)} />
      </label>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Add category"}
      </Button>
    </form>
  );
}

function CategoryItem({ category, onDeleted }: { category: CategoryRow; onDeleted: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: category.id });
  const [name, setName] = useState(category.name);
  const [slug, setSlug] = useState(category.slug);
  const [description, setDescription] = useState(category.description);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function save() {
    setPending(true);
    setError(null);
    setMessage(null);
    const result = await saveCategoryAction({ id: category.id, name, slug, description });
    setPending(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setMessage("Saved.");
  }

  async function remove() {
    setPending(true);
    setError(null);
    const result = await deleteCategoryAction(category.id);
    setPending(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    onDeleted();
  }

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className="flex flex-col gap-3 rounded-lg border bg-background p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          className="cursor-grab rounded border px-2 py-1 text-sm"
          aria-label={`Reorder ${category.name}`}
          {...attributes}
          {...listeners}
        >
          Drag
        </button>
        {category.courseCount > 0 ? (
          <p className="text-sm text-muted-foreground">
            Used by {category.courseCount} {category.courseCount === 1 ? "course" : "courses"}
          </p>
        ) : null}
      </div>
      <label className="flex flex-col gap-1 text-sm">
        Name
        <Input value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Address
        <Input value={slug} onChange={(event) => setSlug(event.target.value)} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Description
        <Textarea value={description} onChange={(event) => setDescription(event.target.value)} />
      </label>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {message ? <p className="text-sm">{message}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={pending} onClick={save}>
          Save
        </Button>
        <Button type="button" variant="outline" disabled={pending || category.courseCount > 0} onClick={remove}>
          Delete
        </Button>
      </div>
    </li>
  );
}
