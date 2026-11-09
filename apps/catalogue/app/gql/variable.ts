import gql from "graphql-tag";
import mappingsFragment from "./fragments/mappings";
import { moduleToString } from "#imports";
export default gql`
  query Variables(
    $variableFilter:VariablesFilter,
    $resourcesFilter:ResourcesFilter,
    ) {
    Variables(filter: $variableFilter) {
      name
      resource {
        name
      }
      table {
        name
        resource {
          id
        }
      }
      label
      description
      ontologyTermURI
      vocabularies {
        name
        code
        codesystem
        ontologyTermURI
        definition
      }
      keywords {
        name
        code
        codesystem
        ontologyTermURI
        definition
      }
      unit {
        name
      }
      repeatUnit {
        name
      }
      repeatMin
      repeatMax
      format {
        name
      }
      mappings ${moduleToString(mappingsFragment)}
    }
    Resources(orderby: { id: ASC }, filter: $resourcesFilter) {
      id
      name
    }
  }
`;
