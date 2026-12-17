"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { z } from "zod";
import { MoreHorizontal, Pencil, Plus, ShieldCheck, Trash2, UserRound, Users } from "lucide-react";
import type { UserDTO } from "@/lib/types";
import { apiFetch, errorMessage } from "@/lib/client";
import { formatDateTime } from "@/lib/question-utils";
import { initials } from "@/lib/utils";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { TableSkeleton } from "@/components/skeletons";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const userFormSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().min(1, "Email is required").email("Enter a valid email address"),
  role: z.enum(["ADMIN", "TEACHER"]),
  password: z.string().max(200),
});
type UserFormValues = z.infer<typeof userFormSchema>;

function RoleBadge({ role }: { role: UserDTO["role"] }) {
  return role === "ADMIN" ? (
    <Badge variant="default">
      <ShieldCheck className="h-3.5 w-3.5" /> Admin
    </Badge>
  ) : (
    <Badge variant="secondary">
      <UserRound className="h-3.5 w-3.5" /> Teacher
    </Badge>
  );
}

export function UsersManager({ currentUserId }: { currentUserId: string }) {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<UserDTO | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<UserDTO | null>(null);

  const { data: users = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["users"],
    queryFn: () => apiFetch<UserDTO[]>("/api/users"),
  });

  const {
    register,
    handleSubmit,
    reset,
    control,
    setError,
    formState: { errors },
  } = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
    defaultValues: { name: "", email: "", role: "TEACHER", password: "" },
  });

  const openCreate = () => {
    setEditing(null);
    reset({ name: "", email: "", role: "TEACHER", password: "" });
    setDialogOpen(true);
  };

  const openEdit = (user: UserDTO) => {
    setEditing(user);
    reset({ name: user.name, email: user.email, role: user.role, password: "" });
    setDialogOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: (values: UserFormValues) => {
      if (editing) {
        const payload: Record<string, unknown> = { name: values.name, email: values.email, role: values.role };
        if (values.password) payload.password = values.password;
        return apiFetch<UserDTO>(`/api/users/${editing.id}`, { method: "PATCH", body: JSON.stringify(payload) });
      }
      return apiFetch<UserDTO>("/api/users", { method: "POST", body: JSON.stringify(values) });
    },
    onSuccess: (user) => {
      toast.success(editing ? "User updated" : "User created", { description: `${user.name} · ${user.email}` });
      queryClient.invalidateQueries({ queryKey: ["users"] });
      setDialogOpen(false);
      setEditing(null);
    },
    onError: (error) => toast.error("Could not save user", { description: errorMessage(error) }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch<{ ok: boolean }>(`/api/users/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("User deleted");
      queryClient.invalidateQueries({ queryKey: ["users"] });
      setDeleteTarget(null);
    },
    onError: (error) => {
      toast.error("Could not delete user", { description: errorMessage(error) });
      setDeleteTarget(null);
    },
  });

  const onSubmit = (values: UserFormValues) => {
    if (!editing && values.password.length < 8) {
      setError("password", { message: "Password must be at least 8 characters" });
      return;
    }
    if (editing && values.password && values.password.length < 8) {
      setError("password", { message: "New password must be at least 8 characters, or leave it blank" });
      return;
    }
    saveMutation.mutate(values);
  };

  const isEditingSelf = editing?.id === currentUserId;

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Users"
        description="Create teacher and admin accounts. Teachers manage their own papers and questions, while admins also manage subjects, topics and question types."
        actions={
          <Button onClick={openCreate}>
            <Plus /> Add user
          </Button>
        }
      />

      {isLoading ? (
        <TableSkeleton rows={5} />
      ) : isError ? (
        <EmptyState
          icon={Users}
          title="Could not load users"
          description="Check your connection and try again. Only admins can view users."
          action={<Button onClick={() => refetch()}>Try again</Button>}
        />
      ) : users.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No users found"
          description="Add a teacher account to get started."
          action={
            <Button onClick={openCreate}>
              <Plus /> Add user
            </Button>
          }
        />
      ) : (
        <>
          <Card className="hidden overflow-hidden shadow-soft md:block">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead>User</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead>Content owned</TableHead>
                  <TableHead className="w-12 text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-bold text-white">
                          {initials(user.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-foreground">
                            {user.name}
                            {user.id === currentUserId ? (
                              <span className="ml-2 text-xs font-normal text-muted-foreground">(you)</span>
                            ) : null}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <RoleBadge role={user.role} />
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDateTime(user.createdAt)}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {user._count?.questions ?? 0} questions · {user._count?.papers ?? 0} papers ·{" "}
                      {user._count?.generatedPapers ?? 0} generated
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${user.name}`}>
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => openEdit(user)}>
                            <Pencil /> Edit user
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            disabled={user.id === currentUserId}
                            onSelect={() => setDeleteTarget(user)}
                            className="text-rose-600 focus:bg-rose-50 focus:text-rose-700 dark:text-rose-400 dark:focus:bg-rose-950"
                          >
                            <Trash2 /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          <div className="space-y-3 md:hidden">
            {users.map((user) => (
              <Card key={user.id} className="p-4 shadow-soft">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-bold text-white">
                      {initials(user.name)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-foreground">
                        {user.name}
                        {user.id === currentUserId ? (
                          <span className="ml-1.5 text-xs font-normal text-muted-foreground">(you)</span>
                        ) : null}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${user.name}`}>
                        <MoreHorizontal />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => openEdit(user)}>
                        <Pencil /> Edit user
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        disabled={user.id === currentUserId}
                        onSelect={() => setDeleteTarget(user)}
                        className="text-rose-600 focus:bg-rose-50 focus:text-rose-700 dark:text-rose-400 dark:focus:bg-rose-950"
                      >
                        <Trash2 /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <RoleBadge role={user.role} />
                  <span className="text-xs text-muted-foreground">Joined {formatDateTime(user.createdAt)}</span>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {user._count?.questions ?? 0} questions · {user._count?.papers ?? 0} papers ·{" "}
                  {user._count?.generatedPapers ?? 0} generated
                </p>
              </Card>
            ))}
          </div>
        </>
      )}

      <Dialog open={dialogOpen} onOpenChange={(open) => (saveMutation.isPending ? null : setDialogOpen(open))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit user" : "Add user"}</DialogTitle>
            <DialogDescription>
              {editing
                ? "Update the profile, role or password. Leave the password blank to keep the current one."
                : "Create an account that can sign in with email and password."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="user-name">Full name</Label>
              <Input id="user-name" placeholder="e.g. Nimal Perera" aria-invalid={Boolean(errors.name)} {...register("name")} />
              {errors.name ? <p className="text-xs font-medium text-destructive">{errors.name.message}</p> : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="user-email">Email address</Label>
              <Input
                id="user-email"
                type="email"
                autoComplete="off"
                placeholder="teacher@school.lk"
                aria-invalid={Boolean(errors.email)}
                {...register("email")}
              />
              {errors.email ? <p className="text-xs font-medium text-destructive">{errors.email.message}</p> : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="user-role">Role</Label>
              <Controller
                control={control}
                name="role"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange} disabled={isEditingSelf}>
                    <SelectTrigger id="user-role">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="TEACHER">Teacher — own papers & questions, full question bank</SelectItem>
                      <SelectItem value="ADMIN">Admin — everything, including subjects, topics, types & users</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
              {isEditingSelf ? (
                <p className="text-xs text-muted-foreground">You cannot change your own admin role.</p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="user-password">{editing ? "New password (optional)" : "Password"}</Label>
              <Input
                id="user-password"
                type="password"
                autoComplete="new-password"
                placeholder={editing ? "Leave blank to keep current password" : "At least 8 characters"}
                aria-invalid={Boolean(errors.password)}
                {...register("password")}
              />
              {errors.password ? <p className="text-xs font-medium text-destructive">{errors.password.message}</p> : null}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} disabled={saveMutation.isPending}>
                Cancel
              </Button>
              <Button type="submit" loading={saveMutation.isPending}>
                {editing ? "Save changes" : "Create user"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(open) => (!open ? setDeleteTarget(null) : null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleteTarget?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              This cannot be undone. A user can only be deleted when they own no papers, questions or generated papers,
              and at least one admin must remain.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              destructive
              disabled={deleteMutation.isPending}
              onClick={(event) => {
                event.preventDefault();
                if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
              }}
            >
              {deleteMutation.isPending ? "Deleting…" : "Delete user"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
