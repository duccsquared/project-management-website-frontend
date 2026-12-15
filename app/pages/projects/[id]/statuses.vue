<template>
  <div class="max-w-settings mx-auto">
    <AppCard :level="1" class="mt-4 gap-4 flex flex-col md:flex-row md:justify-between md:items-center">
      <div class="flex flex-col items-start">
        <h1 class="text-page-title font-page-title text-text-strong">Statuses</h1>
        <p class="text-body font-body text-text-muted mt-1">
          Manage the statuses tasks in this project move through
        </p>
      </div>
      <div class="flex flex-row gap-2">
        <AppButton icon="lucide:plus" @click="openCreatePopup">New status</AppButton>
      </div>
    </AppCard>

    <ProjectNav :project-id="route.params.id" />

    <AppCard v-if="isLoading" :level="1" class="mt-4 flex flex-col items-center">
      <p class="text-caption font-caption">Loading Data...</p>
    </AppCard>

    <AppCard v-else :level="1" class="mt-4 flex flex-col gap-4">
      <AppTable
        :columns="columns"
        :rows="statuses"
        empty-title="No statuses yet"
        empty-message="Create a status so tasks in this project have a workflow to move through."
      >
        <template #cell-actions="{ row }">
          <AppButton
            icon="lucide:pen"
            variant="ghost"
            aria-label="Edit status"
            class="text-primary"
            @click="openEditPopup(row)"
          />
          <AppButton
            icon="lucide:trash"
            variant="ghost"
            aria-label="Delete status"
            class="text-danger"
            @click="openDeletePopup(row)"
          />
        </template>
      </AppTable>
    </AppCard>

    <AppModal
      :open="formPopup"
      :title="isEditing ? 'Edit status' : 'New status'"
      @close="formPopup = false"
    >
      <template #subtitle>
        {{ isEditing ? 'Update the name of this status.' : 'Add a status that tasks in this project can use.' }}
      </template>
      <div class="space-y-4">
        <AppInput label="Name" v-model="form.name" required :error="nameError" @keyup.enter="saveStatus" />
      </div>
      <template #footer>
        <AppButton variant="ghost" @click="formPopup = false">Cancel</AppButton>
        <AppButton @click="saveStatus" :loading="saveLoading" :disabled="!canSave">
          {{ isEditing ? 'Save status' : 'Create status' }}
        </AppButton>
      </template>
    </AppModal>

    <AppModal
      :open="deletePopup"
      title="Delete this status?"
      @close="deletePopup = false"
    >
      <template #subtitle>
        This will permanently remove {{ selectedStatus?.name }}. Tasks currently using it may need a new status. This can't be undone.
      </template>
      <template #footer>
        <AppButton variant="ghost" @click="deletePopup = false">Cancel</AppButton>
        <AppButton variant="danger" @click="deleteStatus" :loading="loadingDelete">Delete status</AppButton>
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

const statuses = ref([]);

const formPopup = ref(false);
const deletePopup = ref(false);

// null = create mode, an object with an id = edit mode
const selectedStatus = ref(null);
const form = ref({ name: '' });

const isEditing = computed(() => !!selectedStatus.value?.id);

const nameError = computed(() =>
  String(form.value.name ?? '').trim().length === 0 ? 'Name is required' : undefined
);

const isDirty = computed(() =>
  String(form.value.name ?? '').trim() !== String(selectedStatus.value?.name ?? '').trim()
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
  statuses.value = (await useApi("GET", "/statuses", { projectId: route.params.id }))?.data ?? [];
}, isLoading)

const openCreatePopup = () => {
  selectedStatus.value = null;
  form.value = { name: '' };
  formPopup.value = true;
}

const openEditPopup = (status) => {
  selectedStatus.value = status;
  form.value = { name: status.name ?? '' };
  formPopup.value = true;
}

const openDeletePopup = (status) => {
  selectedStatus.value = status;
  deletePopup.value = true;
}

const saveStatus = useErrorWrapper(async () => {
  if (!canSave.value) return;

  const payload = {
    name: form.value.name.trim(),
    projectId: Number(route.params.id),
  };

  if (isEditing.value) {
    const response = await useApi("PUT", `/statuses/${selectedStatus.value.id}`, null, payload);
    const updated = response?.data ?? { ...selectedStatus.value, ...payload };
    statuses.value = statuses.value.map((status) => (status.id == updated.id ? { ...status, ...updated } : status));
    showSuccess("Status updated!");
  } else {
    const response = await useApi("POST", "/statuses", null, payload);
    const created = response?.data ?? payload;
    statuses.value = [...statuses.value, created];
    showSuccess("Status created!");
  }

  formPopup.value = false;
}, saveLoading)

const deleteStatus = useErrorWrapper(async () => {
  const response = await useApi("DELETE", `/statuses/${selectedStatus.value.id}`);
  statuses.value = statuses.value.filter(
    (status) => status.id != (response?.data?.id ?? selectedStatus.value.id)
  );
  showSuccess("Status deleted!");
  deletePopup.value = false;
}, loadingDelete)
</script>
