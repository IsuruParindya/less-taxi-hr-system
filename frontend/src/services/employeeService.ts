import type { Employee, EmployeeFilters } from "@/types";
import { MOCK_EMPLOYEES } from "@/data/mock";
import { STORAGE_KEYS, loadFromStorage, saveToStorage, delay } from "@/lib/storage";
import { uid, fullName } from "@/lib/utils";
// import { api } from "@/lib/api"; // Ready for backend: /employees endpoints

function seed(): Employee[] {
  const existing = loadFromStorage<Employee[] | null>(STORAGE_KEYS.EMPLOYEES, null);
  if (existing && existing.length > 0) return existing;
  saveToStorage(STORAGE_KEYS.EMPLOYEES, MOCK_EMPLOYEES);
  return [...MOCK_EMPLOYEES];
}

function persist(list: Employee[]) {
  saveToStorage(STORAGE_KEYS.EMPLOYEES, list);
}

function nextEmployeeCode(list: Employee[]): string {
  const nums = list
    .map((e) => parseInt(e.employeeId.replace(/\D/g, ""), 10))
    .filter((n) => !Number.isNaN(n));
  const next = (nums.length ? Math.max(...nums) : 1000) + 1;
  return `LT-${next}`;
}

export type EmployeeInput = Omit<Employee, "id" | "employeeId"> & { employeeId?: string };

export const employeeService = {
  async list(filters?: EmployeeFilters): Promise<Employee[]> {
    await delay(350);
    let list = seed();
    if (filters?.search) {
      const q = filters.search.toLowerCase().trim();
      list = list.filter((e) => {
        const name = fullName(e.firstName, e.lastName).toLowerCase();
        return (
          name.includes(q) ||
          e.email.toLowerCase().includes(q) ||
          e.employeeId.toLowerCase().includes(q) ||
          e.department.toLowerCase().includes(q) ||
          e.position.toLowerCase().includes(q)
        );
      });
    }
    if (filters?.department && filters.department !== "all") {
      list = list.filter((e) => e.department === filters.department);
    }
    if (filters?.status && filters.status !== "all") {
      list = list.filter((e) => e.status === filters.status);
    }
    if (filters?.role && filters.role !== "all") {
      list = list.filter((e) => e.role === filters.role);
    }
    return list.sort((a, b) => {
      if (a.status !== b.status) return a.status === "active" ? -1 : 1;
      return fullName(a.firstName, a.lastName).localeCompare(fullName(b.firstName, b.lastName));
    });
    // Backend: const { data } = await api.get<Employee[]>("/employees", { params: filters }); return data;
  },

  async getById(id: string): Promise<Employee | null> {
    await delay(250);
    const list = seed();
    return list.find((e) => e.id === id) ?? null;
    // Backend: const { data } = await api.get<Employee>(`/employees/${id}`); return data;
  },

  async create(input: EmployeeInput): Promise<Employee> {
    await delay(450);
    const list = seed();
    const emailExists = list.some((e) => e.email.toLowerCase() === input.email.toLowerCase());
    if (emailExists) throw new Error("An employee with this email already exists.");
    const employee: Employee = {
      ...input,
      id: uid("emp"),
      employeeId: input.employeeId?.trim() || nextEmployeeCode(list),
      avatarColor: input.avatarColor || pickColor(list.length),
    };
    const next = [employee, ...list];
    persist(next);
    return employee;
    // Backend: const { data } = await api.post<Employee>("/employees", input); return data;
  },

  async update(id: string, input: Partial<EmployeeInput>): Promise<Employee> {
    await delay(400);
    const list = seed();
    const idx = list.findIndex((e) => e.id === id);
    if (idx === -1) throw new Error("Employee not found.");
    if (input.email) {
      const emailExists = list.some((e) => e.id !== id && e.email.toLowerCase() === input.email!.toLowerCase());
      if (emailExists) throw new Error("Another employee with this email already exists.");
    }
    const updated: Employee = { ...list[idx], ...input, id: list[idx].id, employeeId: list[idx].employeeId };
    const next = [...list];
    next[idx] = updated;
    persist(next);
    return updated;
    // Backend: const { data } = await api.put<Employee>(`/employees/${id}`, input); return data;
  },

  async setStatus(id: string, status: "active" | "inactive"): Promise<Employee> {
    return this.update(id, { status });
    // Backend: const { data } = await api.patch<Employee>(`/employees/${id}/status`, { status }); return data;
  },

  async remove(id: string): Promise<void> {
    // We prefer deactivation; keep remove for completeness but UI will use deactivation.
    await delay(300);
    const list = seed().filter((e) => e.id !== id);
    persist(list);
    // Backend: await api.delete(`/employees/${id}`);
  },
};

const COLORS = ["#0f766e", "#2563eb", "#7c3aed", "#dc2626", "#ea580c", "#0891b2", "#be185d", "#4f46e5", "#059669", "#ca8a04"];
function pickColor(i: number) {
  return COLORS[i % COLORS.length];
}
