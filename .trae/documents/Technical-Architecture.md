## 1. 架构设计

```mermaid
graph TD
    subgraph "前端 (移动端)"
        A["React 18 + Vite"]
        B["CesiumJS 3D 引擎"]
        C["Apollo Client (GraphQL)"]
        D["UI 组件 (TailwindCSS)"]
        A --> B
        A --> C
        A --> D
    end
    
    subgraph "后端服务"
        E["Node.js + Express"]
        F["GraphQL Server (Apollo)"]
        G["PostGIS 数据查询"]
        E --> F
        F --> G
    end
    
    subgraph "数据层"
        H["PostgreSQL + PostGIS"]
        I["3D Tiles 模型存储"]
    end
    
    C --> F
    G --> H
    B --> I
```

## 2. 技术描述

- **前端框架**: React 18 + Vite 5.x
- **3D 引擎**: CesiumJS 1.114.x
- **样式方案**: TailwindCSS 3.x
- **GraphQL 客户端**: Apollo Client 3.x
- **后端**: Node.js + Express + Apollo Server
- **数据库**: PostgreSQL 15 + PostGIS 3.x
- **3D 模型格式**: 3D Tiles (glTF 内嵌)

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| / | 3D 地图主界面 |
| /pipeline/:id | 管线详情页面 |
| /statistics | 统计分析页面 |

## 4. API 定义 (GraphQL)

### GraphQL Schema

```graphql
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

enum PipelineStatus {
  NORMAL
  WARNING
  EXPIRED
}

type Query {
  pipelines: [Pipeline!]!
  pipeline(id: ID!): Pipeline
  expiredPipelines: [Pipeline!]!
  pipelineStatistics: PipelineStatistics!
}

type PipelineStatistics {
  total: Int!
  expired: Int!
  warning: Int!
  normal: Int!
  byMaterial: [MaterialCount!]!
}

type MaterialCount {
  material: String!
  count: Int!
}
```

### TypeScript 类型定义

```typescript
interface Pipeline {
  id: string;
  name: string;
  diameter: number;
  material: string;
  laidYear: number;
  length: number;
  coordinates: number[];
  status: 'NORMAL' | 'WARNING' | 'EXPIRED';
  age: number;
}

interface PipelineStatistics {
  total: number;
  expired: number;
  warning: number;
  normal: number;
  byMaterial: { material: string; count: number }[];
}
```

## 5. 后端架构

```mermaid
graph LR
    A["GraphQL Resolver"] --> B["Service Layer"]
    B --> C["Repository Layer"]
    C --> D["PostGIS Database"]
```

## 6. 数据模型

### 6.1 ER 图

```mermaid
erDiagram
    PIPELINE {
        uuid id PK
        varchar name
        numeric diameter
        varchar material
        integer laid_year
        numeric length
        geometry geometry
        timestamp created_at
        timestamp updated_at
    }
```

### 6.2 DDL 语句

```sql
-- 启用 PostGIS 扩展
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS postgis_topology;

-- 创建管线表
CREATE TABLE pipelines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    diameter NUMERIC(10, 2) NOT NULL,
    material VARCHAR(100) NOT NULL,
    laid_year INTEGER NOT NULL,
    length NUMERIC(10, 2) NOT NULL,
    geometry GEOMETRY(LINESTRINGZ, 4326) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 创建空间索引
CREATE INDEX idx_pipelines_geometry ON pipelines USING GIST(geometry);

-- 创建材质索引
CREATE INDEX idx_pipelines_material ON pipelines(material);

-- 创建铺设年份索引
CREATE INDEX idx_pipelines_laid_year ON pipelines(laid_year);

-- 插入示例数据
INSERT INTO pipelines (name, diameter, material, laid_year, length, geometry) VALUES
('主供水管道-001', 500, '铸铁', 1998, 1200, 
 ST_GeomFromText('LINESTRINGZ(116.397 39.908 10, 116.400 39.908 10, 116.400 39.910 10)', 4326)),
('燃气管道-A段', 300, 'PE', 2005, 850,
 ST_GeomFromText('LINESTRINGZ(116.395 39.910 8, 116.398 39.910 8, 116.398 39.912 8)', 4326)),
('雨水管-城西', 800, '混凝土', 1995, 2100,
 ST_GeomFromText('LINESTRINGZ(116.392 39.905 12, 116.395 39.905 12, 116.395 39.907 12)', 4326)),
('通信光缆-B1', 100, 'PVC', 2010, 3200,
 ST_GeomFromText('LINESTRINGZ(116.402 39.906 6, 116.405 39.906 6, 116.405 39.909 6)', 4326)),
('供暖主管道', 600, '钢', 2000, 1500,
 ST_GeomFromText('LINESTRINGZ(116.398 39.912 15, 116.401 39.912 15, 116.401 39.915 15)', 4326));
```
