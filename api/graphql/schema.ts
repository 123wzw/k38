import gql from 'graphql-tag'

export const typeDefs = gql`
  enum PipelineStatus {
    NORMAL
    WARNING
    EXPIRED
  }

  type Pipeline {
    id: ID!
    name: String!
    diameter: Float!
    material: String!
    laidYear: Int!
    length: Float!
    coordinates: [Float!]!
    status: PipelineStatus!
    age: Int!
  }

  type MaterialCount {
    material: String!
    count: Int!
  }

  type PipelineStatistics {
    total: Int!
    expired: Int!
    warning: Int!
    normal: Int!
    byMaterial: [MaterialCount!]!
  }

  type Query {
    pipelines: [Pipeline!]!
    pipeline(id: ID!): Pipeline
    expiredPipelines: [Pipeline!]!
    pipelineStatistics: PipelineStatistics!
  }
`
