"use client";

import Link from "next/link";
import { useState } from "react";
import PageTitle from "@/components/PageTitle";
import { LabelPill } from "@/components/Pills";
import {
  cleanSearch,
  highlightParts,
  SEARCH_FILTERS,
  searchCounts,
  searchTaskDetails,
  searchTasks,
  showMessageInResult,
  type SearchFilter,
} from "@/lib/rules";
import { useStore } from "@/lib/store";

const rowLink =
  "flex flex-col gap-2 px-5 py-4 hover:bg-headrow sm:flex-row sm:items-center sm:justify-between lg:px-8";

export default function Search() {
  const state = useStore();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<SearchFilter>("Everything");

  // Search shows everyone's comments, so it is only in the manager's menu.
  if (state.viewer !== "Neha") {
    return (
      <>
        <PageTitle>Search</PageTitle>
        <p>Search is only in the manager&apos;s view.</p>
        <Link
          href="/my-tasks"
          className="inline-flex min-h-11 items-center font-semibold text-brand underline underline-offset-2"
        >
          Go to my tasks
        </Link>
      </>
    );
  }

  const word = cleanSearch(query);
  const results = searchTasks(state.tasks, query);
  const counts = searchCounts(results);
  const showTasks = filter !== "Comments";
  const showComments = filter !== "Tasks";
  const shown = (showTasks ? results.tasks.length : 0) + (showComments ? results.comments.length : 0);

  return (
    <>
      <PageTitle>Search</PageTitle>
      <p className="-mt-3 text-quiet" id="search-hint">
        Tasks, messages, comments and people
      </p>

      <form role="search" className="mt-5" onSubmit={(e) => e.preventDefault()}>
        <label htmlFor="search-box" className="sr-only">
          Search
        </label>
        <input
          id="search-box"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-describedby="search-hint"
          autoComplete="off"
          autoFocus
          className="h-[46px] w-full rounded-field border-2 border-field bg-card px-4 text-lg font-semibold focus:border-brand"
        />
      </form>

      {/* Tells screen-reader users how many results there are as they type. */}
      <p role="status" className="sr-only">
        {word === "" ? "" : counts.Everything === 0 ? `Nothing found for ${word}` : `${counts.Everything} found`}
      </p>

      {word === "" ? (
        <p className="mt-6 text-quiet">Type a word to start, such as a task, a client or a person&apos;s name.</p>
      ) : counts.Everything === 0 ? (
        <div className="mt-6 rounded-card border border-line bg-card px-5 py-10 text-center lg:px-8">
          <p className="font-heading text-2xl font-bold">Nothing found for &ldquo;{word}&rdquo;</p>
          <p className="mt-2 text-quiet">Try a person&apos;s name or a shorter word.</p>
        </div>
      ) : (
        <>
          <div role="group" aria-label="Show" className="mt-5 flex flex-wrap gap-2">
            {SEARCH_FILTERS.map((name) => {
              const active = filter === name;
              return (
                <button
                  key={name}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(name)}
                  className={`min-h-11 rounded-field border-2 bg-card px-4 font-semibold ${
                    active ? "border-brand" : "border-line hover:border-field"
                  }`}
                >
                  {name}, {counts[name]}
                </button>
              );
            })}
          </div>

          {shown === 0 ? (
            <p className="mt-6 text-quiet">
              No {filter.toLowerCase()} found for &ldquo;{word}&rdquo;. Choose Everything to see the rest.
            </p>
          ) : (
            <ul className="mt-7 divide-y divide-line rounded-card border border-line bg-card py-2">
              {showTasks &&
                results.tasks.map((task) => (
                  <li key={task.id}>
                    <Link href={`/task/${task.id}`} className={rowLink}>
                      <span className="min-w-0">
                        <span className="block text-[17px] font-semibold">
                          <Found text={task.title} query={word} />
                        </span>
                        {showMessageInResult(task, word) && (
                          <span className="mt-0.5 block">
                            &ldquo;<Found text={task.message} query={word} />&rdquo;
                          </span>
                        )}
                        <span className="mt-0.5 block text-sm text-quiet">
                          <Found text={task.owner} query={word} />, {searchTaskDetails(task)}
                        </span>
                      </span>
                      <span className="shrink-0">
                        <LabelPill label={task.label} />
                      </span>
                    </Link>
                  </li>
                ))}
              {showComments &&
                results.comments.map(({ task, comment, index }) => (
                  <li key={`${task.id}-${index}`}>
                    <Link href={`/task/${task.id}`} className={rowLink}>
                      <span className="min-w-0">
                        <span className="sr-only">Comment: </span>
                        <span className="block text-[17px] font-semibold">
                          &ldquo;<Found text={comment.text} query={word} />&rdquo;
                        </span>
                        <span className="mt-0.5 block text-sm text-quiet">
                          {comment.by}, {comment.at}, on <Found text={task.title} query={word} />
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}

/** Text with the searched word highlighted. */
function Found({ text, query }: { text: string; query: string }) {
  return (
    <>
      {highlightParts(text, query).map((part, i) =>
        part.found ? (
          <mark key={i} className="rounded-[4px] bg-highlight px-0.5 text-ink">
            {part.text}
          </mark>
        ) : (
          part.text
        ),
      )}
    </>
  );
}
