import { defineComponent, nextTick } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import AttackLogsPage from '@/views/security/attack-logs/index.vue'
import zh from '@/locales/langs/zh.json'

const apiMock = vi.hoisted(() => ({
  fetchAdminAttackLogs: vi.fn(),
}))

vi.mock('@/api/tpot', () => apiMock)

describe('attack logs page', () => {
  beforeEach(() => {
    apiMock.fetchAdminAttackLogs.mockReset()
  })

  function createPageStubs() {
    return {
      ArtTableHeader: { template: '<div><slot name="left" /><slot /><slot name="right" /></div>' },
      ElCard: { template: '<section><slot name="header" /><slot /></section>' },
      ElForm: { template: '<form><slot /></form>' },
      ElFormItem: { template: '<div><slot /></div>' },
      ElSelect: { template: '<select><slot /></select>' },
      ElOption: true,
      ElInput: true,
      ElButton: { template: '<button><slot /></button>' },
      ElSpace: { template: '<div><slot /></div>' },
      ElText: { template: '<span><slot /></span>' },
      ElTable: { template: '<div><slot /></div>' },
      ElTableColumn: true,
      ElPagination: true,
      ElDrawer: true,
      ElDescriptions: true,
      ElDescriptionsItem: true,
      ElDivider: true,
      ElEmpty: true,
      ElTag: true,
    }
  }

  it('loads table rows from the admin API', async () => {
    apiMock.fetchAdminAttackLogs.mockResolvedValue({
      items: [
        {
          id: 42,
          src_ip: '198.51.100.8',
          protocol: 'ssh',
          dest_port: 22,
        },
      ],
      total: 1,
      page: 1,
      page_size: 100,
      range: 'all',
    })
    const i18n = createI18n({
      legacy: false,
      locale: 'zh',
      messages: { zh },
    })
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/security/attack-logs', component: { template: '<div />' } }],
    })
    await router.push('/security/attack-logs')
    await router.isReady()
    const TableStub = defineComponent({
      props: {
        data: {
          type: Array,
          default: () => [],
        },
      },
      template:
        '<div class="table-fixture"><span v-for="row in data" :key="row.id">{{ row.src_ip }}</span><slot /></div>',
    })

    const wrapper = mount(AttackLogsPage, {
      global: {
        plugins: [i18n, createPinia(), router],
        directives: { loading: () => {} },
        stubs: {
          ...createPageStubs(),
          ArtTableHeader: { template: '<div><slot name="left" /><slot /></div>' },
          ElTable: TableStub,
        },
      },
    })

    await flushPromises()
    await nextTick()

    expect(apiMock.fetchAdminAttackLogs).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 1,
        page_size: 100,
        range: 'all',
      }),
    )
    expect(wrapper.get('.table-fixture').text()).toContain('198.51.100.8')
  })

  it('applies attack-log filters from route query', async () => {
    apiMock.fetchAdminAttackLogs.mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      page_size: 100,
      range: '24h',
    })
    const i18n = createI18n({
      legacy: false,
      locale: 'zh',
      messages: { zh },
    })
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/security/attack-logs', component: { template: '<div />' } }],
    })
    await router.push('/security/attack-logs?range=24h&src_ip=198.51.100.8&country=CN&protocol=ssh')
    await router.isReady()

    mount(AttackLogsPage, {
      global: {
        plugins: [i18n, createPinia(), router],
        directives: { loading: () => {} },
        stubs: createPageStubs(),
      },
    })

    await flushPromises()

    expect(apiMock.fetchAdminAttackLogs).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 1,
        page_size: 100,
        range: '24h',
        src_ip: '198.51.100.8',
        country: 'CN',
        protocol: 'ssh',
      }),
    )
  })

  it('blocks invalid destination ports before calling the API', async () => {
    apiMock.fetchAdminAttackLogs.mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      page_size: 100,
      range: 'all',
    })
    const i18n = createI18n({
      legacy: false,
      locale: 'zh',
      messages: { zh },
    })
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/security/attack-logs', component: { template: '<div />' } }],
    })
    await router.push('/security/attack-logs?dest_port=0')
    await router.isReady()

    mount(AttackLogsPage, {
      global: {
        plugins: [i18n, createPinia(), router],
        directives: { loading: () => {} },
        stubs: createPageStubs(),
      },
    })

    await flushPromises()

    expect(apiMock.fetchAdminAttackLogs).not.toHaveBeenCalled()
  })

  it('can request all attack log rows from the table card controls', async () => {
    apiMock.fetchAdminAttackLogs.mockResolvedValue({
      items: [],
      total: 23984,
      page: 1,
      page_size: 50000,
      range: 'all',
    })
    const i18n = createI18n({
      legacy: false,
      locale: 'zh',
      messages: { zh },
    })
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/security/attack-logs', component: { template: '<div />' } }],
    })
    await router.push('/security/attack-logs')
    await router.isReady()

    const wrapper = mount(AttackLogsPage, {
      global: {
        plugins: [i18n, createPinia(), router],
        directives: { loading: () => {} },
        stubs: createPageStubs(),
      },
    })

    await flushPromises()
    apiMock.fetchAdminAttackLogs.mockClear()
    const loadAllButton = wrapper
      .findAll('button')
      .find((button) => button.text() === '查询全部')
    expect(loadAllButton).toBeTruthy()
    await loadAllButton!.trigger('click')
    await flushPromises()

    expect(apiMock.fetchAdminAttackLogs).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 1,
        page_size: 50000,
        range: 'all',
      }),
    )
  })
})
