import { gql } from '@apollo/client'

export const GET_PIPELINES = gql`
  query GetPipelines {
    pipelines {
      id
      name
      diameter
      material
      laidYear
      length
      coordinates
      status
      age
    }
  }
`

export const GET_PIPELINE = gql`
  query GetPipeline($id: ID!) {
    pipeline(id: $id) {
      id
      name
      diameter
      material
      laidYear
      length
      coordinates
      status
      age
    }
  }
`

export const GET_EXPIRED_PIPELINES = gql`
  query GetExpiredPipelines {
    expiredPipelines {
      id
      name
      diameter
      material
      laidYear
      length
      coordinates
      status
      age
    }
  }
`

export const GET_PIPELINE_STATISTICS = gql`
  query GetPipelineStatistics {
    pipelineStatistics {
      total
      expired
      warning
      normal
      byMaterial {
        material
        count
      }
    }
  }
`
