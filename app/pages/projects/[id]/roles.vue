<template>
  <div class="max-w-settings mx-auto">
    <AppCard :level="1" class="mt-4 gap-4 flex flex-col md:flex-row md:justify-between md:items-center">
      <div class="flex flex-col items-start">
        <h1 class="text-page-title font-page-title text-text-strong">Roles</h1>
        <p class="text-body font-body text-text-muted mt-1">
          Manage the roles project members can be assigned to.
        </p>
      </div>
      <div class="flex flex-row gap-2">
        <AppButton icon="lucide:plus" @click="openCreatePopup">New role</AppButton>
      </div>
    </AppCard>

    <ProjectNav :project-id="route.params.id" />

    <AppCard v-if="isLoading" :level="1" class="mt-4 flex flex-col items-center">
      <p class="text-caption font-caption">Loading Data...</p>
    </AppCard>

    <AppCard v-else :level="1" class="mt-4 flex flex-col gap-4">
      <AppTable
        :columns="columns"
        :rows="roles"
        empty-title="No roles yet"
        empty-message="Create a role to assign project members to."
      >
        <template #cell-actions="{ row }">
          <AppButton
            icon="lucide:pen"
            variant="ghost"
            aria-label="Edit role"
            class="text-primary"
            @click="openEditPopup(row)"
          />
          <AppButton
            icon="lucide:trash"
            variant="ghost"
            aria-label="Delete role"
            class="text-danger"
            @click="openDeletePopup(row)"
          />
        </template>
      </AppTable>
    </AppCard>

    <AppModal
      :open="formPopup"
      :title="isEditing ? 'Edit role' : 'New role'"
      @close="formPopup = false"
    >
      <template #subtitle>
        {{ isEditing ? 'Update this role.' : 'Add a role to assign project members to.' }}
      </template>
      <div class="space-y-4">
        <AppInput label="Name" v-model="form.name" required :error="nameError" @keyup.enter="saveRole" />
      </div>
      <template #footer>
        <AppButton variant="ghost" @click="formPopup = false">Cancel</AppButton>
        <AppButton @click="saveRole" :loading="saveLoading" :disabled="!canSave">
          {{ isEditing ? 'Save role' : 'Create role' }}
        </AppButton>
      </template>
    </AppModal>

    <AppModal
      :open="deletePopup"
      title="Delete this role?"
      @close="deletePopup = false"
    >
      <template #subtitle>
        This will permanently remove {{ selectedRole?.name }}. Tasks currently using it may need a new role. This can't be undone.
      </template>
      <template #footer>
        <AppButton variant="ghost" @click="deletePopup = false">Cancel</AppButton>
        <AppButton variant="danger" @click="deleteRole" :loading="loadingDelete">Delete role</AppButton>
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

const roles = ref([]);

const formPopup = ref(false);
const deletePopup = ref(false);

// null = create mode, an object with an id = edit mode
const selectedRole = ref(null);
const form = ref({ name: '' });

const isEditing = computed(() => !!selectedRole.value?.id);

const nameError = computed(() =>
  String(form.value.name ?? '').trim().length === 0 ? 'Name is required' : undefined
);

const isDirty = computed(() =>
  String(form.value.name ?? '').trim() !== String(selectedRole.value?.name ?? '').trim()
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
  roles.value = (await useApi("GET", "/roles", { projectId: route.params.id }))?.data ?? [];
}, isLoading)

const openCreatePopup = () => {
  selectedRole.value = null;
  form.value = { name: '' };
  formPopup.value = true;
}

const openEditPopup = (role) => {
  selectedRole.value = role;
  form.value = { name: role.name ?? '' };
  formPopup.value = true;
}

const openDeletePopup = (role) => {
  selectedRole.value = role;
  deletePopup.value = true;
}

const saveRole = useErrorWrapper(async () => {
  if (!canSave.value) return;

  const payload = {
    name: form.value.name.trim(),
    projectId: Number(route.params.id),
  };

  if (isEditing.value) {
    const response = await useApi("PUT", `/roles/${selectedRole.value.id}`, null, payload);
    const updated = response?.data ?? { ...selectedRole.value, ...payload };
    roles.value = roles.value.map((role) => (role.id == updated.id ? { ...role, ...updated } : role));
    showSuccess("Role updated!");
  } else {
    const response = await useApi("POST", "/roles", null, payload);
    const created = response?.data ?? payload;
    roles.value = [...roles.value, created];
    showSuccess("Role created!");
  }

  formPopup.value = false;
}, saveLoading)

const deleteRole = useErrorWrapper(async () => {
  const response = await useApi("DELETE", `/roles/${selectedRole.value.id}`);
  roles.value = roles.value.filter(
    (role) => role.id != (response?.data?.id ?? selectedRole.value.id)
  );
  showSuccess("Role deleted!");
  deletePopup.value = false;
}, loadingDelete)
</script>
