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
        <AppButton icon="lucide:settings" variant="ghost" :to="`/projects/${route.params.id}/settings`">Settings</AppButton>
        <AppButton icon="lucide:undo" to="/projects">Return</AppButton>
      </div>
    </AppCard>

    <AppCard v-if="isLoading" :level="1" class="mt-8 flex flex-col items-center">
      <p class="text-caption font-caption">Loading Data...</p>
    </AppCard>

    <AppCard v-if="!isLoading" :level="1" class="mt-4 flex flex-col gap-4">
      <AppTable :columns="columns" :rows="tasks">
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
const loadingDelete = ref(false);

const user = ref({});
const project = ref({});
const tasks = ref([])

const selectedtask = ref(null);
const taskPopup = ref(false);
const deletePopup = ref(false);

// New tasks are appended after the highest existing position
const nextPosition = computed(() =>
  tasks.value.reduce((max, task) => Math.max(max, Number(task.position) || 0), 0) + 1
);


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
  // get project
  const projectId = route.params.id;
  project.value = (await useApi("GET", `/projects/${projectId}`, { include: "owner,statuses,priorities,members,members.user"})).data;
  // get tasks
  tasks.value = (await useApi("GET", `/tasks`, {projectId: projectId, include: "status,priority,assignments.projectMember.user"}))?.data ?? [];
  tasks.value.forEach((task) => {
    task.assignedTo = task.assignments.length == 0 ? '-' : (task.assignments.length > 1 ? `${task.assignments.length} members` : task.assignments[0].projectMember.user.name);
  })
  console.log(project.value);
}, isLoading)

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