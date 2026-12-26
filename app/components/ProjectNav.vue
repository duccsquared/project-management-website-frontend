<template>
  <nav
    class="mt-4 flex flex-row items-center gap-1 overflow-x-auto border-b border-border-subtle"
    aria-label="Project sections"
  >
    <NuxtLink
      v-for="item in items"
      :key="item.id"
      :to="item.to"
      :aria-current="item.id === activeId ? 'page' : undefined"
      class="-mb-px inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2 text-secondary font-secondary transition-colors duration-hover ease-out focus-visible:outline-none focus-visible:ring-2"
      :class="
        item.id === activeId
          ? 'border-primary text-text-strong'
          : 'border-transparent text-text-muted hover:text-text-strong'
      "
    >
      <Icon :icon="item.icon" class="w-icon-small h-icon-small" />
      {{ item.label }}
    </NuxtLink>
  </nav>
</template>
<script setup>
import { Icon } from '@iconify/vue'

const props = defineProps({
  // The project whose subpages these tabs navigate between.
  projectId: { type: [String, Number], required: true },
})

const route = useRoute()

const base = computed(() => `/projects/${props.projectId}`)

const items = computed(() => [
  { id: 'overview', label: 'Overview', icon: 'lucide:layout-dashboard', to: base.value },
  { id: 'members', label: 'Project Members', icon: 'lucide:users', to: `${base.value}/members` },
  { id: 'roles', label: 'Roles', icon: 'lucide:user-check', to: `${base.value}/roles` },
  { id: 'statuses', label: 'Statuses', icon: 'lucide:workflow', to: `${base.value}/statuses` },
  { id: 'priorities', label: 'Priorities', icon: 'lucide:book-exclamation-point', to: `${base.value}/priorities`},
  { id: 'settings', label: 'Settings', icon: 'lucide:settings', to: `${base.value}/settings` },
])

// Longest/most specific match wins so the overview tab doesn't stay active
// on its own subpages (e.g. /projects/1/statuses also starts with /projects/1).
const activeId = computed(() => {
  const path = (route.path ?? '').replace(/\/+$/, '')
  const match = [...items.value]
    .sort((a, b) => b.to.length - a.to.length)
    .find((item) => path === item.to)
  return match?.id ?? 'overview'
})
</script>
