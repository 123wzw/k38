import pool from '../config/database.js'

const CURRENT_YEAR = new Date().getFullYear()
const EXPIRATION_YEARS = 20
const WARNING_YEARS = 15

const MOCK_PIPELINES = [
  {
    id: '1',
    name: '主供水管道-001',
    diameter: 500,
    material: '铸铁',
    laidYear: 1998,
    length: 1200,
    coordinates: [
      116.397, 39.908, 10,
      116.398, 39.908, 10,
      116.399, 39.909, 10,
      116.400, 39.909, 10,
    ],
  },
  {
    id: '2',
    name: '燃气管道-A段',
    diameter: 300,
    material: 'PE',
    laidYear: 2005,
    length: 850,
    coordinates: [
      116.395, 39.910, 8,
      116.396, 39.910, 8,
      116.397, 39.911, 8,
      116.398, 39.912, 8,
    ],
  },
  {
    id: '3',
    name: '雨水管-城西',
    diameter: 800,
    material: '混凝土',
    laidYear: 1995,
    length: 2100,
    coordinates: [
      116.392, 39.905, 12,
      116.393, 39.905, 12,
      116.394, 39.906, 12,
      116.395, 39.907, 12,
    ],
  },
  {
    id: '4',
    name: '通信光缆-B1',
    diameter: 100,
    material: 'PVC',
    laidYear: 2010,
    length: 3200,
    coordinates: [
      116.402, 39.906, 6,
      116.403, 39.906, 6,
      116.404, 39.907, 6,
      116.405, 39.909, 6,
    ],
  },
  {
    id: '5',
    name: '供暖主管道',
    diameter: 600,
    material: '钢',
    laidYear: 2000,
    length: 1500,
    coordinates: [
      116.398, 39.912, 15,
      116.399, 39.912, 15,
      116.400, 39.913, 15,
      116.401, 39.915, 15,
    ],
  },
  {
    id: '6',
    name: '污水管-东区',
    diameter: 400,
    material: '混凝土',
    laidYear: 2002,
    length: 980,
    coordinates: [
      116.403, 39.902, 14,
      116.404, 39.902, 14,
      116.405, 39.903, 14,
      116.406, 39.904, 14,
    ],
  },
  {
    id: '7',
    name: '电力电缆-C线',
    diameter: 150,
    material: 'PVC',
    laidYear: 2018,
    length: 2300,
    coordinates: [
      116.390, 39.908, 5,
      116.391, 39.908, 5,
      116.392, 39.909, 5,
      116.393, 39.910, 5,
    ],
  },
  {
    id: '8',
    name: '消防水管-北区',
    diameter: 250,
    material: '钢',
    laidYear: 1999,
    length: 650,
    coordinates: [
      116.396, 39.914, 9,
      116.397, 39.914, 9,
      116.398, 39.915, 9,
      116.399, 39.916, 9,
    ],
  },
]

function calculateStatus(laidYear: number): 'NORMAL' | 'WARNING' | 'EXPIRED' {
  const age = CURRENT_YEAR - laidYear
  if (age >= EXPIRATION_YEARS) return 'EXPIRED'
  if (age >= WARNING_YEARS) return 'WARNING'
  return 'NORMAL'
}

function calculateAge(laidYear: number): number {
  return CURRENT_YEAR - laidYear
}

function transformPipeline(pipeline: typeof MOCK_PIPELINES[0]) {
  return {
    ...pipeline,
    status: calculateStatus(pipeline.laidYear),
    age: calculateAge(pipeline.laidYear),
  }
}

async function queryDatabase(text: string, params?: any[]) {
  try {
    const result = await pool.query(text, params)
    return result.rows
  } catch (error) {
    console.log('Database connection failed, using mock data:', (error as Error).message)
    return null
  }
}

export const resolvers = {
  Query: {
    pipelines: async () => {
      const rows = await queryDatabase(`
        SELECT 
          id,
          name,
          diameter,
          material,
          laid_year as "laidYear",
          length,
          ST_AsText(geometry) as geometry_text
        FROM pipelines
      `)

      if (rows) {
        return rows.map((row: any) => {
          const coords: number[] = []
          const matches = row.geometry_text.match(/[\d.]+ [\d.]+ [\d.]+/g)
          if (matches) {
            matches.forEach((point: string) => {
              const [x, y, z] = point.split(' ').map(Number)
              coords.push(x, y, z)
            })
          }
          return {
            id: row.id,
            name: row.name,
            diameter: parseFloat(row.diameter),
            material: row.material,
            laidYear: parseInt(row.laidYear),
            length: parseFloat(row.length),
            coordinates: coords.length > 0 ? coords : [116.397, 39.908, 10],
            status: calculateStatus(parseInt(row.laidYear)),
            age: calculateAge(parseInt(row.laidYear)),
          }
        })
      }

      return MOCK_PIPELINES.map(transformPipeline)
    },

    pipeline: async (_: any, { id }: { id: string }) => {
      const rows = await queryDatabase(
        `
        SELECT 
          id,
          name,
          diameter,
          material,
          laid_year as "laidYear",
          length,
          ST_AsText(geometry) as geometry_text
        FROM pipelines
        WHERE id = $1
        `,
        [id]
      )

      if (rows && rows[0]) {
        const row = rows[0]
        const coords: number[] = []
        const matches = row.geometry_text.match(/[\d.]+ [\d.]+ [\d.]+/g)
        if (matches) {
          matches.forEach((point: string) => {
            const [x, y, z] = point.split(' ').map(Number)
            coords.push(x, y, z)
          })
        }
        return {
          id: row.id,
          name: row.name,
          diameter: parseFloat(row.diameter),
          material: row.material,
          laidYear: parseInt(row.laidYear),
          length: parseFloat(row.length),
          coordinates: coords.length > 0 ? coords : [116.397, 39.908, 10],
          status: calculateStatus(parseInt(row.laidYear)),
          age: calculateAge(parseInt(row.laidYear)),
        }
      }

      const mockPipeline = MOCK_PIPELINES.find((p) => p.id === id)
      return mockPipeline ? transformPipeline(mockPipeline) : null
    },

    expiredPipelines: async () => {
      const cutoffYear = CURRENT_YEAR - EXPIRATION_YEARS
      const rows = await queryDatabase(
        `
        SELECT 
          id,
          name,
          diameter,
          material,
          laid_year as "laidYear",
          length,
          ST_AsText(geometry) as geometry_text
        FROM pipelines
        WHERE laid_year <= $1
        `,
        [cutoffYear]
      )

      if (rows) {
        return rows.map((row: any) => {
          const coords: number[] = []
          const matches = row.geometry_text.match(/[\d.]+ [\d.]+ [\d.]+/g)
          if (matches) {
            matches.forEach((point: string) => {
              const [x, y, z] = point.split(' ').map(Number)
              coords.push(x, y, z)
            })
          }
          return {
            id: row.id,
            name: row.name,
            diameter: parseFloat(row.diameter),
            material: row.material,
            laidYear: parseInt(row.laidYear),
            length: parseFloat(row.length),
            coordinates: coords.length > 0 ? coords : [116.397, 39.908, 10],
            status: 'EXPIRED' as const,
            age: calculateAge(parseInt(row.laidYear)),
          }
        })
      }

      return MOCK_PIPELINES.filter(
        (p) => CURRENT_YEAR - p.laidYear >= EXPIRATION_YEARS
      ).map(transformPipeline)
    },

    pipelineStatistics: async () => {
      const cutoffExpired = CURRENT_YEAR - EXPIRATION_YEARS
      const cutoffWarning = CURRENT_YEAR - WARNING_YEARS

      const rows = await queryDatabase(`
        SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN laid_year <= $1 THEN 1 ELSE 0 END) as expired,
          SUM(CASE WHEN laid_year > $1 AND laid_year <= $2 THEN 1 ELSE 0 END) as warning,
          SUM(CASE WHEN laid_year > $2 THEN 1 ELSE 0 END) as normal,
          material,
          COUNT(*) as material_count
        FROM pipelines
        GROUP BY material
      `, [cutoffExpired, cutoffWarning])

      if (rows && rows.length > 0) {
        const total = rows.reduce((sum: number, r: any) => sum + parseInt(r.material_count), 0)
        const byMaterial = rows.map((r: any) => ({
          material: r.material,
          count: parseInt(r.material_count),
        }))
        
        const firstRow = rows[0]
        return {
          total,
          expired: parseInt(firstRow.expired || '0'),
          warning: parseInt(firstRow.warning || '0'),
          normal: parseInt(firstRow.normal || '0'),
          byMaterial,
        }
      }

      const pipelines = MOCK_PIPELINES.map(transformPipeline)
      const stats = {
        total: pipelines.length,
        expired: pipelines.filter((p) => p.status === 'EXPIRED').length,
        warning: pipelines.filter((p) => p.status === 'WARNING').length,
        normal: pipelines.filter((p) => p.status === 'NORMAL').length,
      }

      const materialCounts: Record<string, number> = {}
      MOCK_PIPELINES.forEach((p) => {
        materialCounts[p.material] = (materialCounts[p.material] || 0) + 1
      })

      return {
        ...stats,
        byMaterial: Object.entries(materialCounts).map(([material, count]) => ({
          material,
          count,
        })),
      }
    },
  },
}
