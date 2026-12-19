"use client";

import { useState } from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";

export function DropOffChart({ lessons }: { lessons: { id: string; title: string; completed: number }[] }) {
  const [asTable, setAsTable] = useState(false);
  if (lessons.length === 0) {
    return <p>No lessons yet.</p>;
  }
  const data = lessons.map((lesson) => ({
    title: lesson.title.length > 28 ? `${lesson.title.slice(0, 25)}…` : lesson.title,
    completed: lesson.completed,
  }));

  return (
    <div className="flex flex-col gap-3">
      <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => setAsTable((current) => !current)}>
        {asTable ? "Show chart" : "Show data table"}
      </Button>
      {asTable ? (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">Students who completed each lesson</caption>
            <thead>
              <tr className="border-b text-left">
                <th className="py-2 pr-3 font-medium">Lesson</th>
                <th className="py-2 font-medium">Students completed</th>
              </tr>
            </thead>
            <tbody>
              {lessons.map((lesson) => (
                <tr key={lesson.id} className="border-b">
                  <td className="py-2 pr-3">{lesson.title}</td>
                  <td className="py-2">{lesson.completed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="w-full" style={{ height: Math.max(220, lessons.length * 36) }} role="img" aria-label="Students who completed each lesson">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16, top: 8, bottom: 8 }}>
              <XAxis type="number" allowDecimals={false} />
              <YAxis type="category" dataKey="title" width={120} />
              <Tooltip />
              <Bar dataKey="completed" name="Students completed" fill="#2563eb" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
