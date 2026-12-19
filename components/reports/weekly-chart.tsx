"use client";

import { useState } from "react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";

export function WeeklyChart({
  points,
}: {
  points: { week: string; signups: number; enrollments: number }[];
}) {
  const [asTable, setAsTable] = useState(false);
  if (points.length === 0) {
    return <p>No signups or enrollments in this range.</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => setAsTable((current) => !current)}>
        {asTable ? "Show chart" : "Show data table"}
      </Button>
      {asTable ? (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">New signups and enrollments by week</caption>
            <thead>
              <tr className="border-b text-left">
                <th className="py-2 pr-3 font-medium">Week of</th>
                <th className="py-2 pr-3 font-medium">Signups</th>
                <th className="py-2 font-medium">Enrollments</th>
              </tr>
            </thead>
            <tbody>
              {points.map((point) => (
                <tr key={point.week} className="border-b">
                  <td className="py-2 pr-3">{point.week}</td>
                  <td className="py-2 pr-3">{point.signups}</td>
                  <td className="py-2">{point.enrollments}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="h-72 w-full" role="img" aria-label="New signups and enrollments by week">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={points} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="week" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="signups" name="Signups" stroke="#2563eb" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="enrollments" name="Enrollments" stroke="#b45309" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
