import type { IOntologyNode, IVariables } from "../../interfaces/catalogue";
import type { IDefinitionListItem } from "../../interfaces/types";

export function mergeOntologyTerms(...groups: (IOntologyNode[] | undefined)[]) {
  const terms = new Map<string, IOntologyNode>();
  for (const group of groups) {
    for (const term of group ?? []) {
      if (!terms.has(term.name)) terms.set(term.name, term);
    }
  }
  return [...terms.values()];
}

export function referenceItem(
  label: string,
  reference: string
): IDefinitionListItem {
  try {
    const url = new URL(reference);
    if (url.protocol === "http:" || url.protocol === "https:") {
      return {
        label,
        type: "LINK",
        content: { label: reference, url: reference },
      };
    }
  } catch {
    // Keep malformed metadata visible without making it a link.
  }
  return { label, content: reference };
}

export function ontologyIdentifierItems(
  label: string,
  terms: IOntologyNode[]
): IDefinitionListItem[] {
  return terms.flatMap((term) => {
    const items: IDefinitionListItem[] = [];
    if (term.code) {
      items.push({
        label: `${label} code`,
        content: `${term.name}: ${
          term.codesystem ? `${term.codesystem} / ` : ""
        }${term.code}`,
      });
    }

    if (term.ontologyTermURI) {
      items.push(referenceItem(`${term.name} reference`, term.ontologyTermURI));
    }
    return items;
  });
}

export function variableOntologyItems(
  variable: Pick<IVariables, "vocabularies" | "keywords" | "ontologyTermURI">
): IDefinitionListItem[] {
  const items: IDefinitionListItem[] = [];
  if (variable.vocabularies?.length) {
    items.push({
      label: "Vocabularies",
      content: variable.vocabularies,
      type: "ONTOLOGY",
    });
    items.push(...ontologyIdentifierItems("Vocabulary", variable.vocabularies));
  }
  if (variable.keywords?.length) {
    items.push({
      label: "Topics",
      content: variable.keywords,
      type: "ONTOLOGY",
    });
    items.push(...ontologyIdentifierItems("Topic", variable.keywords));
  }
  if (variable.ontologyTermURI) {
    items.push(
      referenceItem(
        "Ontology or terminology reference",
        variable.ontologyTermURI
      )
    );
  }
  return items;
}
