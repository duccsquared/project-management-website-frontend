<template>
  <div class="max-w-settings mx-auto">
    <AppCard :level="1" class="mt-4 gap-4 flex flex-col md:flex-row md:justify-between md:items-center">
      <div class="flex flex-col items-start">
        <h1 class="text-page-title font-page-title text-text-strong">Project Members</h1>
        <p class="text-body font-body text-text-muted mt-1">
          Manage the project members assigned to this project
        </p>
      </div>
      <div class="flex flex-row gap-2">
        <AppButton icon="lucide:plus" @click="openCreatePopup">New project member</AppButton>
      </div>
    </AppCard>

    <ProjectNav :project-id="route.params.id" />

    <AppCard v-if="isLoading" :level="1" class="mt-4 flex flex-col items-center">
      <p class="text-caption font-caption">Loading Data...</p>
    </AppCard>

    <AppCard v-else :level="1" class="mt-4 flex flex-col gap-4">
      <AppTable
        :columns="columns"
        :rows="projectMembers"
        empty-title="No project members yet"
        empty-message="Add a project member for tasks to be assigned to."
      >
        <template #cell-actions="{ row }">
          <AppButton
            icon="lucide:pen"
            variant="ghost"
            aria-label="Edit project member"
            class="text-primary"
            @click="openEditPopup(row)"
          />
          <AppButton
            icon="lucide:trash"
            variant="ghost"
            aria-label="Delete project member"
            class="text-danger"
            @click="openDeletePopup(row)"
          />
        </template>
      </AppTable>
    </AppCard>

    <AppModal
      :open="formPopup"
      :title="isEditing ? 'Edit project member' : 'New project member'"
      @close="formPopup = false"
    >
      <template #subtitle>
        {{ isEditing ? 'Update project member (Not Supported)' : 'Invite a project member to this project.' }}
      </template>
      <div class="space-y-4">
        <AppSelect label="User" v-model="form.userId" required :error="userError" :options="users.map((user) => ({label: user.name, value: user.id}))"/>
        <AppSelect label="Role" v-model="form.roleId" required :options="roles.map((role) => ({label: role.name, value: role.id}))"/>

        </div>
      <template #footer>
        <AppButton variant="ghost" @click="formPopup = false">Cancel</AppButton>
        <AppButton @click="saveProjectMember" :loading="saveLoading" :disabled="!canSave">
          {{ isEditing ? 'Save project member' : 'Create project member' }}
        </AppButton>
      </template>
    </AppModal>

    <AppModal
      :open="deletePopup"
      title="Delete this project member?"
      @close="deletePopup = false"
    >
      <template #subtitle>
        This will unassign {{ selectedProjectMember?.name }} from the project
      </template>
      <template #footer>
        <AppButton variant="ghost" @click="deletePopup = false">Cancel</AppButton>
        <AppButton variant="danger" @click="deleteProjectMember" :loading="loadingDelete">Delete project member</AppButton>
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

const projectMembers = ref([]);
const users = ref([]);
const roles = ref([]);
const formPopup = ref(false);
const deletePopup = ref(false);

// null = create mode, an object with an id = edit mode
const selectedProjectMember = ref(null);
const form = ref({ userId: null });

const isEditing = computed(() => !!selectedProjectMember.value?.id);

const userError = computed(() =>
  form.value.userId == null ? 'User is required' : undefined
);

const isDirty = computed(() =>
  form.value.userId !== selectedProjectMember.value?.userId || form.value.roleId !== selectedProjectMember.value?.roleId
);

const canSave = computed(() => !userError.value && (!isEditing.value || isDirty.value));

const columns = [
  { key: "id", label: "ID" },
  { key: "user.name", label: "Name" },
  { key: "role.name", label: "Role" },
  { key: "actions", label: "Actions" },
]

onMounted(() => {
  fetchData();
})

const fetchData = useErrorWrapper(async () => {
  projectMembers.value = (await useApi("GET", "/project-members", { projectId: route.params.id, include: 'user,role' }))?.data ?? [];
  users.value = (await useApi("GET", "/users"))?.data ?? [];
  roles.value = (await useApi("GET", "/roles", { projectId: route.params.id }))?.data ?? [];
  form.value.userId = users.value[0]?.id 
}, isLoading)

const openCreatePopup = () => {
  selectedProjectMember.value = null;
  form.value = { userId: null, roleId: null };
  formPopup.value = true;
}

const openEditPopup = (projectMember) => {
  selectedProjectMember.value = projectMember;
  form.value = { userId: projectMember.userId, roleId: projectMember.roleId };
  formPopup.value = true;
}

const openDeletePopup = (projectMember) => {
  selectedProjectMember.value = projectMember;
  deletePopup.value = true;
}

const saveProjectMember = useErrorWrapper(async () => {
  if (!canSave.value) return;

  const payload = {
    userId: form.value.userId,
    roleId: form.value.roleId,
    projectId: Number(route.params.id),
  };

  if (isEditing.value) {
    const response = await useApi("PUT", `/project-members/${selectedProjectMember.value.id}`, null, payload);
    // const updated = response?.data ?? { ...selectedProjectMember.value, ...payload };
    showSuccess("Project Member updated!");
    fetchData();
  } else {
    const response = await useApi("POST", "/project-members", null, payload);
    // const created = response?.data ?? payload;
    showSuccess("User invited!");
    fetchData();
  }

  formPopup.value = false;
}, saveLoading)

const deleteProjectMember = useErrorWrapper(async () => {
  const response = await useApi("DELETE", `/project-members/${selectedProjectMember.value.id}`);
  projectMembers.value = projectMembers.value.filter(
    (projectMember) => projectMember.id != (response?.data?.id ?? selectedProjectMember.value.id)
  );
  showSuccess("Project Member deleted!");
  deletePopup.value = false;
}, loadingDelete)
</script>
