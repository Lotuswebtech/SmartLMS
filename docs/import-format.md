# Course import format

One JSON file describes one course. Cover images and PDFs are uploaded beside it and referenced by file name. An admin imports the course at `/admin/import` and chooses the teacher who will own it.

The course is saved as a **draft**. The teacher still submits it, and an admin still publishes it. Nothing is saved if validation finds any error.

`docs/sample-course.json` is a complete example. Its category slug is `culture`, which the seed data creates. Use a slug that already exists under Categories.

## File

| Field | Rule |
| --- | --- |
| `version` | Must be `1`. |
| `course.title` | Required. At most 200 characters. |
| `course.category` | Slug of an existing category. |
| `course.summary` | Required. At most 200 characters. |
| `course.description` | HTML. The same tags allowed in the lesson editor are kept; other tags are removed. |
| `course.learningOutcomes` | Up to 8 short lines. |
| `course.coverImage` | File name of a JPG or PNG uploaded with the JSON. Optional. At most 2 MB. |
| `course.certificateEnabled` | `true` or `false`. Defaults to `true`. |
| `modules` | In course order. At most 50. |
| `modules[].title` | Required. At most 200 characters. |
| `modules[].lessons` | In module order. At most 50 per module. |

Lessons use `"type": "VIDEO"`, `"READING"`, `"PDF"`, or `"QUIZ"`.

| Lesson | Fields |
| --- | --- |
| VIDEO | `title`, `videoUrl` (YouTube, Vimeo, or an `http`/`https` link ending in `.mp4`), optional `estimatedMinutes` (0–600). |
| READING | `title`, optional `bodyHtml`, optional `estimatedMinutes`. |
| PDF | `title`, `pdfFile` (file name of a PDF uploaded with the JSON, at most 20 MB), optional `pdfDownloadable` (default `true`), optional `estimatedMinutes`. |
| QUIZ | `title`, optional `estimatedMinutes`, and `quiz`. |

Quiz fields: `passMark` (1–100, default 70), `maxAttempts` (`null` for unlimited, or 1–100), `shuffleQuestions` (default `false`), `requiredForCertificate` (default `true`), and `questions`. Each question has `text`, `options` (2 to 6 strings), `correctIndex` (starting at 0), and optional `explanation`.

File names are the base name only, matched exactly, including capitalization. A course can reuse one PDF file name on more than one lesson.
