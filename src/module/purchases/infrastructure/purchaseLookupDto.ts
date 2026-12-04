export interface MyPermissionsDto {
  role: string;
  permissions: {
    menuId: string;
    create?: boolean;
    read?: boolean;
    update?: boolean;
    delete?: boolean;
  }[];
}
