import { describe, expect, it } from "vitest";
import {
  mergeOntologyTerms,
  ontologyIdentifierItems,
  referenceItem,
  variableOntologyItems,
} from "./ontologyDetails";

describe("ontology display helpers", () => {
  it("merges collection and event terms without duplicates", () => {
    expect(
      mergeOntologyTerms([{ name: "One", code: "1" }], undefined, [
        { name: "One" },
        { name: "Two" },
      ])
    ).toEqual([{ name: "One", code: "1" }, { name: "Two" }]);
  });

  it("displays codes and links to term references", () => {
    expect(
      ontologyIdentifierItems("Topic", [
        {
          name: "Example",
          codesystem: "NCIT",
          code: "C1",
          ontologyTermURI: "https://example.org/C1",
        },
      ])
    ).toEqual([
      { label: "Topic code", content: "Example: NCIT / C1" },
      {
        label: "Example reference",
        type: "LINK",
        content: {
          label: "https://example.org/C1",
          url: "https://example.org/C1",
        },
      },
    ]);
  });

  it("keeps invalid or unsafe references as text", () => {
    expect(referenceItem("Reference", "javascript:alert(1)")).toEqual({
      label: "Reference",
      content: "javascript:alert(1)",
    });
    expect(referenceItem("Reference", "not a URL")).toEqual({
      label: "Reference",
      content: "not a URL",
    });
  });

  it("builds variable vocabulary, topic and reference fields", () => {
    const items = variableOntologyItems({
      vocabularies: [{ name: "ATC" }],
      keywords: [{ name: "Medication", code: "M" }],
      ontologyTermURI: "https://example.org/term",
    });
    expect(items.map((item) => item.label)).toEqual([
      "Vocabularies",
      "Topics",
      "Topic code",
      "Ontology or terminology reference",
    ]);
    expect(variableOntologyItems({})).toEqual([]);
  });
});
