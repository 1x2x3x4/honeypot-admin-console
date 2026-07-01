<template>
  <ElCard class="topology-panel" shadow="never">
    <template #header>
      <div class="panel-header">
        <div>
          <div class="panel-title">资源链路拓扑</div>
          <div class="panel-subtitle">
            ?? Elasticsearch -> Collector -> MySQL -> FastAPI -> Attack Map / 管理端。
          </div>
        </div>
        <ElTag effect="light" type="primary">资源池</ElTag>
      </div>
    </template>

    <div class="topology-chain" v-loading="loading">
      <template v-for="(node, index) in orderedNodes" :key="node.name">
        <div class="topology-node" :class="getResourceToneClass(node.status)">
          <div class="node-icon">
            <ArtSvgIcon :icon="getNodeIcon(node.type)" />
          </div>
          <div class="node-body">
            <div class="node-title">{{ node.name }}</div>
            <div class="node-desc">{{ node.description || '-' }}</div>
            <div class="node-meta">
              <ElTag :type="getResourceStatusType(node.status)" effect="light" size="small">
                {{ getResourceStatusText(node.status) }}
              </ElTag>
              <span>{{ node.metric || node.type }}</span>
            </div>
          </div>
        </div>
        <div v-if="index < orderedNodes.length - 1" class="topology-arrow">
          <ArtSvgIcon icon="ri:arrow-right-line" />
        </div>
      </template>
    </div>

    <div class="edge-list">
      <ElTag v-for="edge in overview.edges" :key="`${edge.source}-${edge.target}`" effect="plain">
        {{ edge.source }} -> {{ edge.target }}
      </ElTag>
    </div>
  </ElCard>
</template>

<script setup lang="ts">
  import type { ResourceNode, ResourceOverview } from '@/types/tpot'
  import {
    getResourceStatusText,
    getResourceStatusType,
    getResourceToneClass
  } from '@/utils/tpotDisplay'

  const props = withDefaults(defineProps<{
    overview: ResourceOverview
    loading?: boolean
  }>(), {
    loading: false
  })

  const nodeOrder = [
    '?? Elasticsearch',
    'Collector',
    'MySQL',
    'FastAPI',
    'Attack Map',
    '管理端'
  ]

  const orderedNodes = computed<ResourceNode[]>(() => {
    const nodes = [...props.overview.nodes]
    return nodes.sort((a, b) => {
      const aIndex = nodeOrder.indexOf(a.name)
      const bIndex = nodeOrder.indexOf(b.name)
      return (aIndex === -1 ? 99 : aIndex) - (bIndex === -1 ? 99 : bIndex)
    })
  })

  function getNodeIcon(type: string) {
    const iconMap: Record<string, string> = {
      elasticsearch: 'ri:database-2-line',
      collector: 'ri:loop-left-line',
      database: 'ri:database-line',
      api: 'ri:cloud-line',
      frontend: 'ri:dashboard-line',
      admin: 'ri:admin-line',
      server: 'ri:server-line'
    }
    return iconMap[type] || 'ri:node-tree'
  }
</script>

<style scoped lang="scss">
  .topology-panel {
    border-radius: 8px;
  }

  .panel-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }

  .panel-title {
    color: var(--art-gray-900);
    font-size: 16px;
    font-weight: 700;
  }

  .panel-subtitle {
    margin-top: 6px;
    color: var(--art-gray-500);
    font-size: 12px;
  }

  .topology-chain {
    display: flex;
    align-items: stretch;
    gap: 10px;
    overflow-x: auto;
    padding-bottom: 4px;
  }

  .topology-node {
    display: flex;
    gap: 12px;
    min-width: 210px;
    min-height: 110px;
    padding: 14px;
    border: 1px solid var(--art-card-border);
    border-radius: 8px;
    background: var(--art-main-bg-color);
  }

  .node-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 38px;
    height: 38px;
    flex: 0 0 38px;
    border-radius: 8px;
    color: var(--el-color-primary);
    background: var(--el-color-primary-light-9);
    font-size: 20px;
  }

  .node-body {
    min-width: 0;
  }

  .node-title {
    color: var(--art-gray-900);
    font-weight: 600;
  }

  .node-desc {
    margin-top: 6px;
    color: var(--art-gray-500);
    font-size: 12px;
  }

  .node-meta {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 10px;
    color: var(--art-gray-500);
    font-size: 12px;
  }

  .topology-arrow {
    display: flex;
    align-items: center;
    color: var(--art-gray-500);
    font-size: 22px;
  }

  .edge-list {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 14px;
  }

  .tone-success {
    border-color: var(--el-color-success-light-5);
  }

  .tone-warning {
    border-color: var(--el-color-warning-light-5);
  }

  .tone-danger {
    border-color: var(--el-color-danger-light-5);
  }

  .tone-primary {
    border-color: var(--el-color-primary-light-5);
  }

  @media screen and (width <= 768px) {
    .panel-header {
      align-items: flex-start;
      flex-direction: column;
    }
  }
</style>
