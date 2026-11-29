import type { ErrorMessageKey, ViewState } from "@/constants";
import type { CustomerStatus } from "@/domain";
import type { Nullable, PageCursor } from "@/types";
import type { CustomerSearchField } from "../constants";

/**
 * @file Contratos del listado de clientes del negocio (KAN-87, KAN-89).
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
