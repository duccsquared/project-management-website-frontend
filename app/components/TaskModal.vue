<template>
  <AppModal :open="open" :title="modalTitle" dismissible width="max-w-lg" @close="closePopup()">
    <template #subtitle>
      <div v-if="showForm && isCreate">Fill in the details below to add a task to this project.</div>
      <div v-else-if="!showForm">{{ task?.description }}</div>
    </template>
    <div v-if="showForm" class="flex flex-col gap-4 p-4">
      <AppInput label="Name" v-model="editedTask.name" required />
      <AppTextarea label="Description" v-model="editedTask.description"/>
      <AppInput label="Status" v-model="editedTask.status" placeholder="e.g. To Do"/>
      <AppInput label="Priority" v-model="editedTask.priority" placeholder="e.g. Medium"/>
      <AppInput label="Due Date" v-model="editedTask.dueDate" type="date"/>
    </div>
    <div v-else-if="task!=null" class="flex flex-col gap-4 p-4" >
      <div class="flex flex-row justify-between">
         <p class="font-bold">Created Date</p>
         <p>{{ task.createdAt }}</p>
      </div>
      <div class="flex flex-row justify-between">
         <p class="font-bold">Updated Date</p>
         <p>{{ task.updatedAt }}</p>
      </div>
      <div class="flex flex-row justify-between">
         <p class="font-bold">Assigned To</p>
         <p>{{ task.assignedTo }}</p>
      </div>
      <div class="flex flex-row justify-between">
         <p class="font-bold">Status</p>
         <p>{{ task.status }}</p>
      </div>
      <div class="flex flex-row justify-between">
         <p class="font-bold">Priority</p>
         <p>{{ task.priority }}</p>
      </div>
      <div class="flex flex-row justify-between">
         <p class="font-bold">Due Date</p>
         <p>{{ task.dueDate }}</p>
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
const { formatDate } = useFormatDate();
const { showSuccess, showError } = useNotification();

const props = defineProps({
  open: { type: Boolean, default: false },
  // The task being viewed/edited. (null = new mode)
  task: { type: Object, default: null },
  // Required when creating a task
  projectId: { type: [String, Number], default: null },
  // Position used for newly created tasks
  nextPosition: { type: Number, default: 0 },
})
const emit = defineEmits(['close', 'save'])

const saveLoading = ref(false);
const editMode = ref(false);
const editedTask = ref({});

// no id = new task
const isCreate = computed(() => !props.task?.id)
// show form when editing or creating
const showForm = computed(() => editMode.value || isCreate.value)
const modalTitle = computed(() => (isCreate.value ? 'New task' : props.task?.name ?? 'Task'))
const canSave = computed(() => String(editedTask.value.name ?? '').trim().length > 0)

const emptyTask = () => ({
  name: '',
  description: '',
  status: 'To Do',
  priority: 'Medium',
  dueDate: '',
})

// reset the form state every time the modal is opened
watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) return
    if (props.task?.id) {
      editedTask.value = { ...props.task, dueDate: formatDate(props.task.dueDate) ?? '' }
      editMode.value = false
    } else {
      editedTask.value = emptyTask()
      editMode.value = true
    }
  },
  { immediate: true }
)

const editTask = () => {
  // clone so cancelling an edit doesn't mutate the row in the table
  editedTask.value = { ...props.task, dueDate: formatDate(props.task?.dueDate) ?? '' }
  editMode.value = true
}

const saveTask = useErrorWrapper(async () => {
  if (!canSave.value) {
    showError('Name is required')
    return
  }

  const payload = {
    name: editedTask.value.name,
    description: editedTask.value.description,
    status: editedTask.value.status,
    priority: editedTask.value.priority,
    dueDate: editedTask.value.dueDate ? formatDate(editedTask.value.dueDate, 'iso') : null,
  }

  let response
  if (isCreate.value) {
    payload.projectId = Number(props.projectId)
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