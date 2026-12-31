<template>
  <div class="max-w-dashboard mx-auto">
    <AppCard :level="1" class="mt-4 gap-4 flex flex-col md:flex-row md:justify-between md:items-center">
      <div class="flex flex-col items-start">
        <h1 class="text-page-title font-page-title text-text-strong">{{ project.name ?? '-' }}</h1>
        <p class="text-body font-body text-text-muted mt-1">
          Project summary and details details
        </p>
      </div>
      <div class="flex flex-row gap-2">
        <AppButton icon="lucide:plus" @click="openCreateTaskPopup">New Task</AppButton>
        <AppButton icon="lucide:undo" to="/projects">Return</AppButton>
      </div>
    </AppCard>

    <ProjectNav :project-id="route.params.id" />

    <AppCard v-if="isLoading" :level="1" class="mt-8 flex flex-col items-center">
      <p class="text-caption font-caption">Loading Data...</p>
    </AppCard>

    <AppCard v-if="!isLoading" :level="1" class="mt-4 flex flex-col gap-4">

      <!-- search -->
      <div class="flex flex-row gap-4">
        <AppInput placeholder="Search task names..." v-model="searchValue" class="grow-1"/>
      </div>

      <!-- filter -->
      <div class="flex flex-col md:flex-row gap-4">
        <AppSelect label="Status" v-model="filterStatusId" :options="statusOptions" @change="fetchTasksWithWrapper" class="grow-1"/>
        <AppSelect label="Priority" v-model="filterPriorityId" :options="priorityOptions" @change="fetchTasksWithWrapper" class="grow-1"/>
        <AppSelect label="Assignee" v-model="filterMemberId" :options="projectMemberOptions" @change="fetchTasksWithWrapper" class="grow-1"/>
      </div>

      <!-- table -->
      <AppCard v-if="isTasksLoading" :level="1" class="mt-8 flex flex-col items-center">
        <p class="text-caption font-caption">Loading Data...</p>
      </AppCard>

      <AppTable v-if="!isTasksLoading" :columns="columns" :rows="tasks">
        <template #cell-actions="{ row }">
          <AppButton icon="lucide:eye" variant="ghost" class="text-blue-500" @click="openTaskPopup(row)"/>
          <AppButton icon="lucide:trash" variant="ghost" class="text-red-500" @click="openDeleteTaskPopup(row)"/>
        </template>
      </AppTable>
    </AppCard>

    <TaskModal
      :open="taskPopup"
      :project="project"
      :task="selectedtask"
      :project-id="route.params.id"
      :next-position="nextPosition"
      @close="taskPopup = false"
      @save="fetchData"
    />

    <AppModal
      :open="deletePopup"
      title="Delete this task?"
      @close="deletePopup = false"
    >
      <template #subtitle>
        This will permanently remove {{ selectedtask?.name }}. This can't be undone.
      </template>
      <template #footer>
        <AppButton variant="ghost" @click="deletePopup = false">Cancel</AppButton>
        <AppButton variant="danger" @click="deleteTask" :loading="loadingDelete">Delete task</AppButton>
      </template>
    </AppModal>
  </div>
</template>
<script setup>
import { onMounted } from 'vue';
import { useErrorWrapper } from '~/composables/useErrorWrapper';
import { useApi } from '~/composables/useApi';
import useNotification from '~/composables/useNotification'
import { useFormatDate } from '~/composables/useFormatDate';
import { includes } from 'zod';
const { showSuccess, showError } = useNotification();
const { formatDate } = useFormatDate();
const route = useRoute()

const isLoading = ref(false);
const isTasksLoading = ref(false);
const loadingDelete = ref(false);

const user = ref({});
const project = ref({});
const tasks = ref([])
const statuses = ref([]);
const priorities = ref([]);
const projectMembers = ref([]);

const searchValue = ref("")
const filterStatusId = ref(null);
const filterPriorityId = ref(null);
const filterMemberId = ref(null);

const selectedtask = ref(null);
const taskPopup = ref(false);
const deletePopup = ref(false);

// debounced search value
const debouncedSearchValue = ref(searchValue.value);
watch(searchValue, (newValue) => {
  clearTimeout(debouncedSearchValue.timeout);
  debouncedSearchValue.timeout = setTimeout(() => {
    debouncedSearchValue.value = newValue;
    fetchTasksWithWrapper();
  }, 300);
});

// New tasks are appended after the highest existing position
const nextPosition = computed(() =>
  tasks.value.reduce((max, task) => Math.max(max, Number(task.position) || 0), 0) + 1
);

const statusOptions = computed(() => {
  return [{label: 'All', value: null}, ...statuses.value.map((status) => ({label: status.name, value: status.id}))]
})
const priorityOptions = computed(() => {
  return [{label: 'All', value: null}, ...priorities.value.map((priorities) => ({label: priorities.name, value: priorities.id}))]
})
const projectMemberOptions = computed(() => {
  return [{label: 'All', value: null}, ...projectMembers.value.map((projectMembers) => ({label: projectMembers.user.name, value: projectMembers.id}))]
})

const columns = [
  {key: "id", label: "ID"},
  {key: "name", label: "Name"},
  {key: "status.name", label: "Status"},
  {key: "priority.name", label: "Priority"},
  {key: "assignedTo", label: "Assigned To"},
  {key: "dueDate", label: "Due Date", format: (date) => formatDate(date,'DD-MM-YYYY')},
  {key: "actions", label: "Actions"}
]

onMounted(() => {
  fetchData();
})

const fetchData = useErrorWrapper(async () => {
  user.value = JSON.parse(sessionStorage.getItem("user"));
  await Promise.all([ fetchProject(), fetchTasks(), fetchStatuses(), fetchPriorities(), fetchMembers()])
  console.log(project.value);
}, isLoading)

const fetchProject = async () => {
  const projectId = route.params.id;
  project.value = (await useApi("GET", `/projects/${projectId}`, { include: "owner,statuses,priorities,members,members.user"})).data;
}

const fetchTasksWithWrapper = useErrorWrapper(async () => {
  await fetchTasks()
}, isTasksLoading)

const fetchTasks = async () => {
  const projectId = route.params.id;
  const taskParams = {projectId: projectId, include: "status,priority,assignments.projectMember.user"}
  if(searchValue.value != '') { taskParams['name$contains'] = searchValue.value}
  if(filterStatusId.value != null) { taskParams['statusId'] = filterStatusId.value }
  if(filterPriorityId.value != null) { taskParams['priorityId'] = filterPriorityId.value }
  if(filterMemberId.value != null) { taskParams['assignments$some.projectMember.id$equals'] = filterMemberId.value }
  tasks.value = (await useApi("GET", `/tasks`, taskParams))?.data ?? [];
  tasks.value.forEach((task) => {
    task.assignedTo = task.assignments.length == 0 ? '-' : (task.assignments.length > 1 ? `${task.assignments.length} members` : task.assignments[0].projectMember.user.name);
  })
}

const fetchStatuses = async () => {
  statuses.value = (await useApi("GET", "/statuses", { projectId: route.params.id }))?.data ?? [];
}

const fetchPriorities = async () => {
  priorities.value = (await useApi("GET", "/priorities", { projectId: route.params.id }))?.data ?? [];
}

const fetchMembers = async () => {
  projectMembers.value = (await useApi("GET", "/project-members", { projectId: route.params.id, include: 'user,role' }))?.data ?? [];
}

const openTaskPopup = (task) => {
  selectedtask.value = task;
  taskPopup.value = true;
}

const openCreateTaskPopup = () => {
  selectedtask.value = null;
  taskPopup.value = true;
}

const openDeleteTaskPopup = (task) => {
  selectedtask.value = task;
  deletePopup.value = true;
}

const deleteTask = useErrorWrapper(async () => {
  const response = await useApi("DELETE", `/tasks/${selectedtask.value.id}`)
  tasks.value = tasks.value.filter((task) => task.id != (response?.data?.id ?? selectedtask.value.id))
  showSuccess("Task deleted!")
  deletePopup.value = false;
}, loadingDelete)
</script>