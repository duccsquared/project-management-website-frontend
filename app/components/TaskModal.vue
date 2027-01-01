<template>
  <AppModal :open="open" :title="modalTitle" dismissible width="max-w-lg" @close="closePopup()">
    <template #subtitle>
      <div v-if="showForm && isCreate">Fill in the details below to add a task to this project.</div>
      <div v-else-if="!showForm">{{ task?.description }}</div>
    </template>
    <div v-if="showForm" class="flex flex-col gap-4 p-4">
      <AppInput label="Name" v-model="editedTask.name" required />
      <AppTextarea label="Description" v-model="editedTask.description"/>
      <AppSelect label="Status" v-model="editedTask.statusId" :options="project.statuses.map((status) => ({label: status.name, value: status.id}))"/>
      <AppSelect label="Priority" v-model="editedTask.priorityId" :options="project.priorities.map((priority) => ({label: priority.name, value: priority.id}))"/>
      <AppInput label="Due Date" v-model="editedTask.dueDate" type="date"/>
      <div>
        <p class="mb-1.5 block text-secondary font-medium text-text-strong">Assigned Members</p>
        <div class="mb-4 flex flex-col gap-2 pt-2">
          <div v-if="editedTask.assignments.length > 0" v-for="member in editedTask.assignments" class="flex flex-row justify-between">
            <p>{{ memberNameMap[member.projectMemberId] }}</p>
            <AppButton icon="lucide:trash" variant="ghost" class="text-red-500" @click="() => editedTask.assignments.splice(editedTask.assignments.findIndex((x) => x == member),1)"></AppButton>
          </div>
          <p v-else class="text-secondary text-text-subtle">No project members assigned</p>
        </div>
        <div class="flex flex-row gap-2 items-end">
          <AppSelect v-model="newMemberId" :options="project.members.map((member) => ({label: member.user.name, value: member.id}))"/>
          <AppButton icon="lucide:plus" variant="primary" @click="editedTask.assignments.push({projectMemberId: newMemberId})"></AppButton>
        </div>
      </div>
    </div>
    <div v-else-if="task!=null" class="flex flex-col gap-4 p-4" >
      <div class="flex flex-row justify-between">
         <p class="font-bold">Created Date</p>
         <p>{{ formatFullDate(task.createdAt) }}</p>
      </div>
      <div class="flex flex-row justify-between">
         <p class="font-bold">Updated Date</p>
         <p>{{ formatFullDate(task.updatedAt) }}</p>
      </div>
      <div>
        <p class="mb-1.5 block font-bold">Assigned Members</p>
        <div class="flex flex-col gap-2 pt-2">
          <div v-if="editedTask.assignments.length > 0" v-for="member in editedTask.assignments">
            <p>{{ memberNameMap[member.projectMemberId] }}</p>
          </div>
          <p v-else class="text-secondary text-text-subtle">No project members assigned</p>
        </div>
      </div>
      <div class="flex flex-row justify-between">
         <p class="font-bold">Status</p>
         <p>{{ status }}</p>
      </div>
      <div class="flex flex-row justify-between">
         <p class="font-bold">Priority</p>
         <p>{{ priority }}</p>
      </div>
      <div class="flex flex-row justify-between">
         <p class="font-bold">Due Date</p>
         <p>{{ formatFullDate(task.dueDate) }}</p>
      </div>
      <div>
        <p class="mb-1.5 block font-bold">Comments</p>
        <div class="mb-3 flex flex-col gap-2 pt-2">
          <AppCard v-if="comments.length > 0" v-for="comment in comments" :key="comment.id" class="flex flex-col gap-1 p-3">
            <div class="flex flex-row justify-between bord">
              <p class="font-semibold">{{ comment.user.name }}</p>
              <p class="font-light">{{ formatFullDate(comment.createdAt) }}</p>
            </div>
            <p class="text-secondary text-text-subtle">{{ comment.content }}</p>
          </AppCard>
          <p v-else class="text-secondary text-text-subtle">No comments made yet.</p>
        </div>
        <AppTextarea v-model="commentText" class="mb-3" placeholder="Write a comment..."/>
        <AppButton @click="sendComment">Send Comment</AppButton>
      </div>
    </div>
    <template #footer>
      <template v-if="showForm">
        <AppButton variant="ghost" @click="cancelForm">Cancel</AppButton>
        <AppButton
          variant="primary"
          @click="saveTask"
          :loading="saveLoading"
          :disabled="!canSave"
        >
          {{ isCreate ? 'Create Task' : 'Save Task' }}
        </AppButton>
      </template>
      <AppButton v-else variant="primary" @click="editTask">Edit Task</AppButton>
    </template>
  </AppModal>
</template>
<script setup>
import { useFormatDate } from '~/composables/useFormatDate';
import { useErrorWrapper } from '~/composables/useErrorWrapper';
import { useApi } from '~/composables/useApi';
import { computed, ref, watch } from 'vue';
const { formatDate, formatTime } = useFormatDate();
const { showSuccess, showError } = useNotification();

const props = defineProps({
  open: { type: Boolean, default: false },
  // the project that the task belongs to
  project: { type: Object, default: null },
  // The task being viewed/edited. (null = new mode)
  task: { type: Object, default: null },
  // Position used for newly created tasks
  nextPosition: { type: Number, default: 0 },
})
const emit = defineEmits(['close', 'save'])

const saveLoading = ref(false);
const editMode = ref(false);
const editedTask = ref({});

const newMemberId = ref(null);

const comments = ref([]);
const commentText = ref('');

// no id = new task
const isCreate = computed(() => !props.task?.id)
// show form when editing or creating
const showForm = computed(() => editMode.value || isCreate.value)
const modalTitle = computed(() => (isCreate.value ? 'New task' : props.task?.name ?? 'Task'))
const canSave = computed(() => String(editedTask.value.name ?? '').trim().length > 0)

const status = computed(() => props.project.statuses.find((status) => status.id == props.task.statusId)?.name)
const priority = computed(() => props.project.priorities.find((priority) => priority.id == props.task.priorityId)?.name)

const memberNameMap = computed(() => {
  const obj = {}
  for(let projectMember of props.project.members) {
    obj[projectMember.id] = projectMember.user.name
  }
  return obj
})
const emptyTask = () => ({
  name: '',
  description: '',
  status: 'To Do',
  priority: 'Medium',
  dueDate: '',
  assignments: []
})

// reset the form state every time the modal is opened
watch(
  () => props.open,
  async (isOpen) => {
    if (!isOpen) return
    if (props.task?.id) {
      editedTask.value = { 
        ...props.task, 
        dueDate: formatDate(props.task.dueDate) ?? '',
      }
      comments.value = (await useApi("GET", "/comments", { taskId: props.task.id, include: 'user' }))?.data ?? [];
      editMode.value = false
    } else {
      editedTask.value = emptyTask()
      editMode.value = true
    }
  },
  { immediate: true }
)

const formatFullDate = (date) => {
  return `${formatDate(date, 'yyyy-mm-dd')} ${formatTime(date, 'hh:mm')}`
}

const editTask = () => {
  // clone so cancelling an edit doesn't mutate the row in the table
  editedTask.value = { 
    ...props.task, 
    dueDate: formatDate(props.task.dueDate) ?? '',
  }
  editMode.value = true
}

const saveTask = useErrorWrapper(async () => {
  if (!canSave.value) {
    showError('Name is required')
    return
  }

  const payload = {
    ...editedTask.value,
    dueDate: editedTask.value.dueDate ? formatDate(editedTask.value.dueDate, 'iso') : null,
  }

  let response
  if (isCreate.value) {
    payload.projectId = Number(props.project.id)
    payload.position = props.nextPosition
    response = await useApi('POST', '/tasks', null, payload)
    showSuccess('Task created')
  } else {
    response = await useApi('PUT', `/tasks/${editedTask.value.id}`, null, payload)
    showSuccess('Task updated')
  }

  emit('save', response?.data ?? payload)
  closePopup()
}, saveLoading)

const sendComment = useErrorWrapper(async () => {
  if (!commentText.value || commentText.value.trim() === '') {
    showError('Comment cannot be empty')
    return
  }

  const payload = {
    taskId: props.task.id,
    userId: JSON.parse(sessionStorage.getItem("user")).id,
    content: commentText.value.trim(),
  }

  const response = await useApi('POST', '/comments', null, payload)
  comments.value.push(response?.data ?? payload)
  commentText.value = ''
  showSuccess('Comment added')
}, saveLoading)

const cancelForm = () => {
  // Creating: there's nothing to go back to, so close the modal.
  // Editing: return to the read-only view of the task.
  if (isCreate.value) {
    closePopup()
    return
  }
  editMode.value = false
}

const closePopup = () => {
  editMode.value = false;
  editedTask.value = {};
  emit('close')
}
</script>