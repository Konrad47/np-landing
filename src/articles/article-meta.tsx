// An article's date and topics, as its card and its own page show them. Server code. It has no styles
// of its own: the caller styles the row through `className`.

import { polishDate } from '@/content/shared';

type ArticleMetaProps = {
  /** `2026-12-03`. */
  readonly date: string;
  /** Topic names, in the order the article lists them. */
  readonly topics: readonly string[];
  readonly className?: string;
};

export function ArticleMeta({ date, topics, className }: ArticleMetaProps) {
  return (
    <div className={className}>
      <time dateTime={date}>{polishDate(date)}</time>
      <ul>
        {topics.map((topic) => (
          <li key={topic}>{topic}</li>
        ))}
      </ul>
    </div>
  );
}
