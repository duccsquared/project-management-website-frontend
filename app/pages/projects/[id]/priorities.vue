<template>
  <div class="max-w-settings mx-auto">
    <AppCard :level="1" class="mt-4 gap-4 flex flex-col md:flex-row md:justify-between md:items-center">
      <div class="flex flex-col items-start">
        <h1 class="text-page-title font-page-title text-text-strong">Priorities</h1>
        <p class="text-body font-body text-text-muted mt-1">
          Manage the priorities tasks in this project move through
        </p>
      </div>
      <div class="flex flex-row gap-2">
        <AppButton icon="lucide:plus" @click="openCreatePopup">New priority</AppButton>
      </div>
    </AppCard>

    <ProjectNav :project-id="route.params.id" />

    <AppCard v-if="isLoading" :level="1" class="mt-4 flex flex-col items-center">
      <p class="text-caption font-caption">Loading Data...</p>
    </AppCard>

    <AppCard v-else :level="1" class="mt-4 flex flex-col gap-4">
      <AppTable
        :columns="columns"
        :rows="priorities"
        empty-title="No priorities yet"
        empty-message="Create a priority so tasks in this project have a workflow to move through."
      >
        <template #cell-actions="{ row }">
          <AppButton
            icon="lucide:pen"
            variant="ghost"
            aria-label="Edit priority"
            class="text-primary"
            @click="openEditPopup(row)"
          />
          <AppButton
            icon="lucide:trash"
            variant="ghost"
            aria-label="Delete priority"
            class="text-danger"
            @click="openDeletePopup(row)"
          />
        </template>
      </AppTable>
    </AppCard>

    <AppModal
      :open="formPopup"
      :title="isEditing ? 'Edit priority' : 'New priority'"
      @close="formPopup = false"
    >
      <template #subtitle>
        {{ isEditing ? 'Update the name of this priority.' : 'Add a priority that tasks in this project can use.' }}
      </template>
      <div class="space-y-4">
        <AppInput label="Name" v-model="form.name" required :error="nameError" @keyup.enter="savePriority" />
      </div>
      <template #footer>
        <AppButton variant="ghost" @click="formPopup = false">Cancel</AppButton>
        <AppButton @click="savePriority" :loading="saveLoading" :disabled="!canSave">
          {{ isEditing ? 'Save priority' : 'Create priority' }}
        </AppButton>
      </template>
    </AppModal>

    <AppModal
      :open="deletePopup"
      title="Delete this priority?"
      @close="deletePopup = false"
    >
      <template #subtitle>
        This will permanently remove {{ selectedPriority?.name }}. Tasks currently using it may need a new priority. This can't be undone.
      </template>
      <template #footer>
        <AppButton variant="ghost" @click="deletePopup = false">Cancel</AppButton>
        <AppButton variant="danger" @click="deletePriority" :loading="loadingDelete">Delete priority</AppButton>
      </template>
    </AppModal>
  </div>
</template>
<script setup>
import { useErrorWrapper } from '~/composables/useErrorWrapper';
import { useApi } from '~/composables/useApi';
import useNotification from '~/composables/useNotification'

const { showSuccess } = useNotification();
const route = useRoute();

const isLoading = ref(false);
const saveLoading = ref(false);
const loadingDelete = ref(false);

const priorities = ref([]);

const formPopup = ref(false);
const deletePopup = ref(false);

// null = create mode, an object with an id = edit mode
const selectedPriority = ref(null);
const form = ref({ name: '' });

const isEditing = computed(() => !!selectedPriority.value?.id);

const nameError = computed(() =>
  String(form.value.name ?? '').trim().length === 0 ? 'Name is required' : undefined
);

const isDirty = computed(() =>
  String(form.value.name ?? '').trim() !== String(selectedPriority.value?.name ?? '').trim()
);

const canSave = computed(() => !nameError.value && (!isEditing.value || isDirty.value));

const columns = [
  { key: "id", label: "ID" },
  { key: "name", label: "Name" },
  { key: "actions", label: "Actions" },
]

onMounted(() => {
  fetchData();
})

const fetchData = useErrorWrapper(async () => {
  priorities.value = (await useApi("GET", "/priorities", { projectId: route.params.id }))?.data ?? [];
}, isLoading)

const openCreatePopup = () => {
  selectedPriority.value = null;
  form.value = { name: '' };
  formPopup.value = true;
}

const openEditPopup = (priority) => {
  selectedPriority.value = priority;
  form.value = { name: priority.name ?? '' };
  formPopup.value = true;
}

const openDeletePopup = (priority) => {
  selectedPriority.value = priority;
  deletePopup.value = true;
}

const savePriority = useErrorWrapper(async () => {
  if (!canSave.value) return;

  const payload = {
    name: form.value.name.trim(),
    projectId: Number(route.params.id),
  };

  if (isEditing.value) {
    const response = await useApi("PUT", `/priorities/${selectedPriority.value.id}`, null, payload);
    const updated = response?.data ?? { ...selectedPriority.value, ...payload };
    priorities.value = priorities.value.map((priority) => (priority.id == updated.id ? { ...priority, ...updated } : priority));
    showSuccess("Priority updated!");
  } else {
    const response = await useApi("POST", "/priorities", null, payload);
    const created = response?.data ?? payload;
    priorities.value = [...priorities.value, created];
    showSuccess("Priority created!");
  }

  formPopup.value = false;
}, saveLoading)

const deletePriority = useErrorWrapper(async () => {
  const response = await useApi("DELETE", `/priorities/${selectedPriority.value.id}`);
  priorities.value = priorities.value.filter(
    (priority) => priority.id != (response?.data?.id ?? selectedPriority.value.id)
  );
  showSuccess("Priority deleted!");
  deletePopup.value = false;
}, loadingDelete)
</script>
