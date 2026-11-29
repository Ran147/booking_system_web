import type { BaseSyntheticEvent } from "react";
import type { UseFormReturn } from "react-hook-form";
import type { ErrorMessageKey, ViewState } from "@/constants";
import type { CustomerStatus } from "@/domain";
import type { MutationError, Nullable, PageCursor } from "@/types";
import type {
  CreateCustomerErrorReason,
  CustomerSearchField,
} from "../constants";
import type { CustomerFormValues } from "./CustomerForm.schema";

/**
 * @file Contratos del listado (KAN-89) y del alta (KAN-88) de clientes del negocio (KAN-87).
 */

/**
 * @typedef {Object} CustomerListFilters
 * @property {string} searchTerm - Lo que se escribio en la caja de busqueda.
 * @property {CustomerStatus | ""} status - Filtro por estado; vacio es todos.
 */
export interface CustomerListFilters {
  readonly searchTerm: string;
  readonly status: CustomerStatus | "";
}

/**
 * @typedef {Object} CustomerListItem
 * @property {Nullable<string>} email - Correo, si el cliente lo tiene.
 * @property {Nullable<string>} fullName - Nombre completo, si se conoce.
 * @property {string} id - Identificador del documento `Customer`.
 * @property {Nullable<string>} phone - Telefono tal como se escribio.
 * @property {CustomerStatus} status - `active` o `blocked`.
 */
export interface CustomerListItem {
  readonly email: Nullable<string>;
  readonly fullName: Nullable<string>;
  readonly id: string;
  readonly phone: Nullable<string>;
  readonly status: CustomerStatus;
}

/**
 * @typedef {Object} CustomerListQueryParams
 * @property {string} businessId - Negocio de la sesion, nunca de la URL.
 * @property {CustomerListFilters} filters - Filtros activos.
 * @property {Nullable<PageCursor>} pageCursor - Ultimo documento de la pagina anterior.
 * @property {number} pageSize - Tamano de pagina (`PAGINATION`).
 */
export interface CustomerListQueryParams {
  readonly businessId: string;
  readonly filters: CustomerListFilters;
  readonly pageCursor: Nullable<PageCursor>;
  readonly pageSize: number;
}

/**
 * @typedef {Object} CustomerSearch
 * @property {CustomerSearchField} field - Campo que se consulta.
 * @property {string} value - Valor ya normalizado para ese campo.
 */
export interface CustomerSearch {
  readonly field: CustomerSearchField;
  readonly value: string;
}

/**
 * @typedef {Object} CustomerListViewModel
 * @property {ErrorMessageKey} errorMessageKey - Clave de `common:errors.*` del ultimo fallo.
 * @property {CustomerListFilters} filters - Filtros leidos de la URL.
 * @property {() => void} handleClearFilters - Quita busqueda y filtro.
 * @property {() => void} handleCreateClick - Abre el formulario para registrar un cliente (KAN-88).
 * @property {() => void} handleNextPageClick - Pasa a la pagina siguiente.
 * @property {() => void} handlePreviousPageClick - Vuelve a la pagina anterior.
 * @property {() => void} handleRetry - Vuelve a pedir la pagina actual.
 * @property {(searchTerm: string) => void} handleSearchChange - Cambia la busqueda.
 * @property {(status: CustomerStatus | "") => void} handleStatusFilterChange - Cambia el filtro.
 * @property {boolean} hasActiveFilters - Hay busqueda o filtro aplicados.
 * @property {boolean} hasNextPage - Existe una pagina siguiente.
 * @property {boolean} hasPreviousPage - Existe una pagina anterior.
 * @property {boolean} isReadOnly - El negocio esta `inactive` o `suspended`.
 * @property {readonly CustomerListItem[]} items - Clientes de la pagina actual.
 * @property {number} pageNumber - Numero de la pagina actual, desde 1.
 * @property {number} totalCount - Total de clientes con los filtros.
 * @property {ViewState} viewState - Cargando, error, vacio o listo.
 */
export interface CustomerListViewModel {
  readonly errorMessageKey: ErrorMessageKey;
  readonly filters: CustomerListFilters;
  readonly handleClearFilters: () => void;
  readonly handleCreateClick: () => void;
  readonly handleNextPageClick: () => void;
  readonly handlePreviousPageClick: () => void;
  readonly handleRetry: () => void;
  readonly handleSearchChange: (searchTerm: string) => void;
  readonly handleStatusFilterChange: (status: CustomerStatus | "") => void;
  readonly hasActiveFilters: boolean;
  readonly hasNextPage: boolean;
  readonly hasPreviousPage: boolean;
  readonly isReadOnly: boolean;
  readonly items: readonly CustomerListItem[];
  readonly pageNumber: number;
  readonly totalCount: number;
  readonly viewState: ViewState;
}

/**
 * Contrato del callable createCustomer (KAN-88). Coincide campo por campo con
 * functions/src/customers/models/CreateCustomer.mutation.ts.
 * @typedef {Object} CreateCustomerPayload
 * @property {string} businessId - Negocio de la sesion, nunca de la URL.
 * @property {string} fullName - Nombre completo, recortado.
 * @property {string} phone - Telefono tal como se escribio, recortado.
 */
export interface CreateCustomerPayload {
  readonly businessId: string;
  readonly fullName: string;
  readonly phone: string;
}

/**
 * @typedef {Object} CreateCustomerResponse
 * @property {string} customerId - Identificador del `Customer` creado.
 */
export interface CreateCustomerResponse {
  readonly customerId: string;
}

/**
 * Error del alta con el motivo que manda el servidor.
 * @typedef {Object} CreateCustomerMutationError
 * @property {Nullable<string>} existingCustomerId - Cliente que ya tiene ese telefono.
 * @property {Nullable<string>} existingPhone - Su telefono tal como esta guardado.
 * @property {Nullable<CreateCustomerErrorReason>} reason - `businessReadOnly` o `duplicatePhone`.
 */
export interface CreateCustomerMutationError extends MutationError {
  readonly existingCustomerId: Nullable<string>;
  readonly existingPhone: Nullable<string>;
  readonly reason: Nullable<CreateCustomerErrorReason>;
}

/**
 * @typedef {Object} CustomerFormViewModel
 * @property {UseFormReturn<CustomerFormValues>} form - Estado del formulario.
 * @property {() => void} handleCancel - Vuelve al listado sin guardar.
 * @property {() => void} handleOpenDuplicateCustomer - Abre el cliente que ya tiene ese telefono.
 * @property {(event?: BaseSyntheticEvent) => Promise<void>} handleSubmit - Valida y guarda.
 * @property {boolean} hasDuplicatePhone - El telefono ya es de otro cliente del negocio.
 * @property {boolean} isReadOnly - El negocio esta `inactive` o `suspended`.
 * @property {boolean} isSubmitting - El alta esta en curso.
 * @property {Nullable<string>} serverErrorKey - Clave i18n del ultimo error del servidor.
 */
export interface CustomerFormViewModel {
  readonly form: UseFormReturn<CustomerFormValues>;
  readonly handleCancel: () => void;
  readonly handleOpenDuplicateCustomer: () => void;
  readonly handleSubmit: (event?: BaseSyntheticEvent) => Promise<void>;
  readonly hasDuplicatePhone: boolean;
  readonly isReadOnly: boolean;
  readonly isSubmitting: boolean;
  readonly serverErrorKey: Nullable<string>;
}
