import gql from "graphql-tag";
export default gql`
  query Tables($resource: String, $name: String) {
    Tables(
      filter: {
        resource: { id: { equals: [$resource] } }
        name: { equals: [$name] }
      }
    ) {
      resource {
        id
      }
      name
      description
      label
      unitOfObservation {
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
      numberOfRows
      mappedTo {
        source {
          name
        }
        target {
          name
        }
      }
      mappedFrom {
        source {
          name
        }
        target {
          name
        }
      }
      sinceVersion
      untilVersion
    }
  }
`;
