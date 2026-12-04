import type { BaseSyntheticEvent } from "react";
import type { UseFormReturn } from "react-hook-form";
import type { ErrorMessageKey, ViewState } from "@/constants";
import type { BookingStatus, CustomerStatus } from "@/domain";
import type { MutationError, Nullable, PageCursor } from "@/types";
import type {
  ChangeCustomerStatusErrorReason,
  CreateCustomerErrorReason,
  CustomerSearchField,
  CustomerStatusChangeText,
  DeleteCustomerErrorReason,
  UpdateCustomerErrorReason,
} from "../constants";
import type { CustomerFormValues } from "./CustomerForm.schema";
import type { CustomerNoteValues } from "./CustomerNote.schema";
import type { CustomerStatusNoteValues } from "./CustomerStatusNote.schema";

/**
 * @file Contratos del listado (KAN-89), del alta (KAN-88) y del perfil (KAN-90) de clientes del negocio (KAN-87).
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
 * @property {boolean} isEditing - Edita un cliente existente (KAN-91): muestra el correo.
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
  readonly isEditing: boolean;
  readonly isReadOnly: boolean;
  readonly isSubmitting: boolean;
  readonly serverErrorKey: Nullable<string>;
}

/**
 * Cliente del perfil (KAN-90).
 * @typedef {Object} CustomerDetail
 * @property {Nullable<string>} email - Correo, si lo tiene.
 * @property {Nullable<string>} fullName - Nombre completo, si se conoce.
 * @property {boolean} hasAccount - El registro esta ligado a una cuenta (`userId`).
 * @property {string} id - Identificador del documento `Customer`.
 * @property {boolean} [isAnonymized] - Tiene `anonymizedAt` (KAN-98); si falta, no lo esta.
 * @property {Nullable<string>} phone - Telefono tal como se escribio.
 * @property {CustomerStatus} status - `active` o `blocked`.
 * @property {readonly CustomerStatusChange[]} [statusHistory] - Bloqueos y desbloqueos, en el orden en que pasaron (KAN-94).
 */
export interface CustomerDetail {
  readonly email: Nullable<string>;
  readonly fullName: Nullable<string>;
  readonly hasAccount: boolean;
  readonly id: string;
  readonly isAnonymized?: boolean;
  readonly phone: Nullable<string>;
  readonly status: CustomerStatus;
  readonly statusHistory?: readonly CustomerStatusChange[];
}

/**
 * Un cambio de estado del cliente (KAN-93, KAN-94).
 * @typedef {Object} CustomerStatusChange
 * @property {Date} changedAt - Cuando paso.
 * @property {string} note - Motivo o nota interna.
 * @property {CustomerStatus} status - Estado al que paso.
 */
export interface CustomerStatusChange {
  readonly changedAt: Date;
  readonly note: string;
  readonly status: CustomerStatus;
}

/**
 * Una fila del historial de estados, lista para mostrar (AC-KAN-94-05).
 * @typedef {Object} CustomerStatusHistoryRow
 * @property {string} formattedDate - Fecha y hora en la zona del negocio.
 * @property {string} key - Clave estable de la fila.
 * @property {string} note - Nota del cambio.
 * @property {CustomerStatus} status - Estado al que paso.
 */
export interface CustomerStatusHistoryRow {
  readonly formattedDate: string;
  readonly key: string;
  readonly note: string;
  readonly status: CustomerStatus;
}

/**
 * Una reserva del cliente en este negocio, con lo que muestra el historial.
 * @typedef {Object} CustomerBookingItem
 * @property {string} id - Identificador de la reserva.
 * @property {number} priceInCents - Precio de `serviceSnapshot`.
 * @property {string} serviceName - Nombre de `serviceSnapshot`.
 * @property {Date} startsAt - Inicio de la reserva.
 * @property {BookingStatus} status - Estado de la reserva.
 */
export interface CustomerBookingItem {
  readonly id: string;
  readonly priceInCents: number;
  readonly serviceName: string;
  readonly startsAt: Date;
  readonly status: BookingStatus;
}

/**
 * @typedef {Object} CustomerBookingRow
 * @property {string} formattedDate - Fecha y hora en la zona del negocio.
 * @property {string} formattedPrice - Precio en la moneda del negocio.
 * @property {string} id - Identificador de la reserva.
 * @property {string} serviceName - Nombre del servicio.
 * @property {BookingStatus} status - Estado de la reserva.
 */
export interface CustomerBookingRow {
  readonly formattedDate: string;
  readonly formattedPrice: string;
  readonly id: string;
  readonly serviceName: string;
  readonly status: BookingStatus;
}

/**
 * @typedef {Object} CustomerBookingsQueryParams
 * @property {string} businessId - Negocio de la sesion, nunca de la URL.
 * @property {string} customerId - Cliente del perfil.
 * @property {Nullable<PageCursor>} pageCursor - Ultima reserva de la pagina anterior.
 * @property {number} pageSize - Tamano de pagina (`PAGINATION`).
 */
export interface CustomerBookingsQueryParams {
  readonly businessId: string;
  readonly customerId: string;
  readonly pageCursor: Nullable<PageCursor>;
  readonly pageSize: number;
}

/**
 * Numeros clave sobre todas las reservas del cliente (AS-4).
 * @typedef {Object} CustomerMetrics
 * @property {number} cancelledCount - Reservas `cancelled`.
 * @property {Nullable<Date>} lastVisitAt - Inicio de la ultima reserva `completed`.
 * @property {number} noShowCount - Reservas `no_show`.
 * @property {number} totalCount - Reservas en cualquier estado.
 */
export interface CustomerMetrics {
  readonly cancelledCount: number;
  readonly lastVisitAt: Nullable<Date>;
  readonly noShowCount: number;
  readonly totalCount: number;
}

/**
 * @typedef {Object} CustomerProfileViewModel
 * @property {readonly CustomerBookingRow[]} bookingRows - Reservas de la pagina actual.
 * @property {ErrorMessageKey} bookingsErrorMessageKey - Clave de `common:errors.*` del historial.
 * @property {number} bookingsPageNumber - Pagina actual del historial, desde 1.
 * @property {ViewState} bookingsViewState - Estado del historial.
 * @property {Nullable<CustomerDetail>} customer - Cliente; `null` si no existe.
 * @property {ErrorMessageKey} detailErrorMessageKey - Clave de `common:errors.*` del cliente.
 * @property {boolean} canEdit - El cliente cargo y no esta anonimizado (AC-KAN-91-06).
 * @property {() => void} handleBackClick - Vuelve al listado.
 * @property {() => void} handleEditClick - Abre el formulario de edicion (KAN-91).
 * @property {() => void} handleNextBookingsPage - Pagina siguiente del historial.
 * @property {() => void} handlePreviousBookingsPage - Pagina anterior del historial.
 * @property {() => void} handleRetryBookings - Vuelve a pedir el historial y las metricas.
 * @property {() => void} handleRetryDetail - Vuelve a pedir el cliente.
 * @property {boolean} hasNextBookingsPage - Hay otra pagina de reservas.
 * @property {boolean} hasPreviousBookingsPage - Hay una pagina anterior.
 * @property {boolean} isDetailError - Fallo la carga del cliente.
 * @property {boolean} isDetailLoading - El cliente esta cargando.
 * @property {boolean} isNotFound - El cliente no existe en este negocio.
 * @property {boolean} isReadOnly - El negocio esta en solo lectura: no se edita.
 * @property {Nullable<string>} lastVisitLabel - Ultima visita ya formateada, o `null`.
 * @property {Nullable<CustomerMetrics>} metrics - Numeros clave, cuando cargaron.
 */
export interface CustomerProfileViewModel {
  readonly bookingRows: readonly CustomerBookingRow[];
  readonly bookingsErrorMessageKey: ErrorMessageKey;
  readonly bookingsPageNumber: number;
  readonly bookingsViewState: ViewState;
  readonly customer: Nullable<CustomerDetail>;
  readonly detailErrorMessageKey: ErrorMessageKey;
  readonly canEdit: boolean;
  readonly handleBackClick: () => void;
  readonly handleEditClick: () => void;
  readonly handleNextBookingsPage: () => void;
  readonly handlePreviousBookingsPage: () => void;
  readonly handleRetryBookings: () => void;
  readonly handleRetryDetail: () => void;
  readonly hasNextBookingsPage: boolean;
  readonly hasPreviousBookingsPage: boolean;
  readonly isDetailError: boolean;
  readonly isDetailLoading: boolean;
  readonly isNotFound: boolean;
  readonly isReadOnly: boolean;
  readonly lastVisitLabel: Nullable<string>;
  readonly metrics: Nullable<CustomerMetrics>;
}

/**
 * Contrato del callable changeCustomerStatus (KAN-93). Coincide campo por
 * campo con functions/src/customers/models/ChangeCustomerStatus.mutation.ts.
 * @typedef {Object} ChangeCustomerStatusPayload
 * @property {string} businessId - Negocio de la sesion, nunca de la URL.
 * @property {string} customerId - Cliente que cambia.
 * @property {string} note - Motivo o nota interna, recortada.
 * @property {CustomerStatus} status - Estado de destino: `blocked` bloquea, `active` desbloquea.
 */
export interface ChangeCustomerStatusPayload {
  readonly businessId: string;
  readonly customerId: string;
  readonly note: string;
  readonly status: CustomerStatus;
}

/**
 * @typedef {Object} ChangeCustomerStatusResponse
 * @property {string} customerId - Cliente que cambio.
 * @property {CustomerStatus} status - Su estado nuevo.
 */
export interface ChangeCustomerStatusResponse {
  readonly customerId: string;
  readonly status: CustomerStatus;
}

/**
 * Error del cambio de estado con el motivo que manda el servidor.
 * @typedef {Object} ChangeCustomerStatusMutationError
 * @property {Nullable<ChangeCustomerStatusErrorReason>} reason - `businessReadOnly` o `invalidTransition`.
 */
export interface ChangeCustomerStatusMutationError extends MutationError {
  readonly reason: Nullable<ChangeCustomerStatusErrorReason>;
}

/**
 * Salida de `useCustomerStatusChangeViewModel`: bloquear (KAN-93) o
 * desbloquear (KAN-94) segun el estado del cliente.
 * @typedef {Object} CustomerStatusChangeViewModel
 * @property {UseFormReturn<CustomerStatusNoteValues>} form - Motivo o nota del cambio.
 * @property {() => void} handleClose - Cierra el dialogo sin cambiar nada.
 * @property {() => void} handleOpen - Abre el dialogo.
 * @property {(event?: BaseSyntheticEvent) => Promise<void>} handleSubmit - Valida y cambia el estado.
 * @property {boolean} isOpen - El dialogo esta abierto.
 * @property {boolean} isReadOnly - El negocio esta `inactive` o `suspended`.
 * @property {boolean} isSubmitting - El cambio esta en curso.
 * @property {Nullable<string>} serverErrorKey - Clave i18n del ultimo error del servidor.
 * @property {CustomerStatus} targetStatus - `blocked` si esta `active`, `active` si esta `blocked`.
 * @property {CustomerStatusChangeText} text - Claves i18n del dialogo para ese destino.
 */
export interface CustomerStatusChangeViewModel {
  readonly form: UseFormReturn<CustomerStatusNoteValues>;
  readonly handleClose: () => void;
  readonly handleOpen: () => void;
  readonly handleSubmit: (event?: BaseSyntheticEvent) => Promise<void>;
  readonly isOpen: boolean;
  readonly isReadOnly: boolean;
  readonly isSubmitting: boolean;
  readonly serverErrorKey: Nullable<string>;
  readonly targetStatus: CustomerStatus;
  readonly text: CustomerStatusChangeText;
}

/**
 * Borrar un cliente sin reservas (KAN-95). El negocio sale de la sesion.
 * @typedef {Object} DeleteCustomerPayload
 * @property {string} businessId - Negocio de la sesion, nunca de la URL.
 * @property {string} customerId - Cliente del perfil.
 */
export interface DeleteCustomerPayload {
  readonly businessId: string;
  readonly customerId: string;
}

/**
 * @typedef {Object} DeleteCustomerResponse
 * @property {string} customerId - Cliente borrado.
 */
export interface DeleteCustomerResponse {
  readonly customerId: string;
}

/**
 * Datos nuevos de un cliente (KAN-91). Se manda el registro completo.
 * @typedef {Object} UpdateCustomerPayload
 * @property {string} businessId - Negocio de la sesion, nunca de la URL.
 * @property {string} customerId - Cliente que se edita.
 * @property {Nullable<string>} email - Correo, o `null` si se dejo vacio.
 * @property {string} fullName - Nombre ya recortado.
 * @property {string} phone - Telefono tal como se escribio.
 */
export interface UpdateCustomerPayload {
  readonly businessId: string;
  readonly customerId: string;
  readonly email: Nullable<string>;
  readonly fullName: string;
  readonly phone: string;
}

/**
 * @typedef {Object} UpdateCustomerResponse
 * @property {string} customerId - Cliente editado.
 */
export interface UpdateCustomerResponse {
  readonly customerId: string;
}

/**
 * @typedef {Object} DeleteCustomerMutationError
 * @property {Nullable<DeleteCustomerErrorReason>} reason - `businessReadOnly` o `hasBookings`.
 */
export interface DeleteCustomerMutationError extends MutationError {
  readonly reason: Nullable<DeleteCustomerErrorReason>;
}

/**
 * Accion "Eliminar" del perfil (KAN-95).
 * @typedef {Object} CustomerDeleteViewModel
 * @property {() => void} handleClose - Cierra el dialogo sin borrar (AC-KAN-95-06).
 * @property {() => void} handleConfirm - Borra el cliente.
 * @property {() => void} handleOpen - Abre el dialogo de confirmacion.
 * @property {boolean} isDeleting - El borrado esta en curso.
 * @property {boolean} isOpen - El dialogo esta abierto.
 * @property {boolean} isReadOnly - El negocio esta en solo lectura (KAN-49).
 * @property {Nullable<string>} serverErrorKey - Clave completa del error del servidor.
 */
export interface CustomerDeleteViewModel {
  readonly handleClose: () => void;
  readonly handleConfirm: () => void;
  readonly handleOpen: () => void;
  readonly isDeleting: boolean;
  readonly isOpen: boolean;
  readonly isReadOnly: boolean;
  readonly serverErrorKey: Nullable<string>;
}

/**
 * @typedef {Object} UpdateCustomerMutationError
 * @property {Nullable<string>} existingCustomerId - Cliente que ya tiene ese telefono.
 * @property {Nullable<UpdateCustomerErrorReason>} reason - `businessReadOnly`, `customerAnonymized` o `duplicatePhone`.
 */
export interface UpdateCustomerMutationError extends MutationError {
  readonly existingCustomerId: Nullable<string>;
  readonly reason: Nullable<UpdateCustomerErrorReason>;
}

/**
 * Pagina para editar un cliente (KAN-91): el formulario de KAN-88 mas la carga
 * del cliente.
 * @typedef {Object} CustomerEditViewModel
 * @property {ErrorMessageKey} detailErrorMessageKey - Clave de `common:errors.*` al cargar.
 * @property {() => void} handleRetryDetail - Vuelve a pedir el cliente.
 * @property {boolean} hasAccount - Tiene cuenta: solo cambia la copia del negocio (AC-KAN-91-02).
 * @property {boolean} isAnonymized - Anonimizado: no se muestra el formulario (AC-KAN-91-06).
 * @property {boolean} isDetailError - Fallo la carga del cliente.
 * @property {boolean} isDetailLoading - El cliente esta cargando.
 * @property {boolean} isNotFound - El cliente no existe en este negocio.
 */
export interface CustomerEditViewModel extends CustomerFormViewModel {
  readonly detailErrorMessageKey: ErrorMessageKey;
  readonly handleRetryDetail: () => void;
  readonly hasAccount: boolean;
  readonly isAnonymized: boolean;
  readonly isDetailError: boolean;
  readonly isDetailLoading: boolean;
  readonly isNotFound: boolean;
}

/**
 * Nota interna nueva (KAN-92). El negocio sale de la sesion.
 * @typedef {Object} AddCustomerNotePayload
 * @property {string} businessId - Negocio de la sesion, nunca de la URL.
 * @property {string} createdBy - `uid` de quien escribe; la regla lo exige.
 * @property {string} customerId - Cliente del perfil.
 * @property {string} text - Texto ya recortado, 1 a 1000 caracteres (AS-7).
 */
export interface AddCustomerNotePayload {
  readonly businessId: string;
  readonly createdBy: string;
  readonly customerId: string;
  readonly text: string;
}

/**
 * Una nota interna guardada.
 * @typedef {Object} CustomerNoteItem
 * @property {Date} createdAt - Cuando se guardo.
 * @property {string} id - Identificador de la nota.
 * @property {string} text - Texto de la nota.
 */
export interface CustomerNoteItem {
  readonly createdAt: Date;
  readonly id: string;
  readonly text: string;
}

/**
 * @typedef {Object} CustomerNoteRow
 * @property {string} formattedDate - Fecha y hora en la zona del negocio.
 * @property {string} id - Identificador de la nota.
 * @property {string} text - Texto de la nota.
 */
export interface CustomerNoteRow {
  readonly formattedDate: string;
  readonly id: string;
  readonly text: string;
}

/**
 * @typedef {Object} CustomerNotesQueryParams
 * @property {string} businessId - Negocio de la sesion, nunca de la URL.
 * @property {string} customerId - Cliente del perfil.
 * @property {Nullable<PageCursor>} pageCursor - Ultima nota de la pagina anterior.
 * @property {number} pageSize - Tamano de pagina (`PAGINATION`).
 */
export interface CustomerNotesQueryParams {
  readonly businessId: string;
  readonly customerId: string;
  readonly pageCursor: Nullable<PageCursor>;
  readonly pageSize: number;
}

/**
 * Notas internas del perfil (KAN-92).
 * @typedef {Object} CustomerNotesViewModel
 * @property {UseFormReturn<CustomerNoteValues>} form - Formulario de la nota nueva.
 * @property {() => void} handleNextPage - Pagina siguiente de notas.
 * @property {() => void} handlePreviousPage - Pagina anterior de notas.
 * @property {() => void} handleRetry - Vuelve a pedir las notas.
 * @property {(event?: BaseSyntheticEvent) => Promise<void>} handleSubmit - Guarda la nota.
 * @property {boolean} hasNextPage - Hay otra pagina de notas.
 * @property {boolean} hasPreviousPage - Hay una pagina anterior.
 * @property {boolean} isReadOnly - El negocio esta en solo lectura (KAN-49).
 * @property {boolean} isSubmitting - La nota se esta guardando.
 * @property {readonly CustomerNoteRow[]} noteRows - Notas de la pagina, la mas nueva primero.
 * @property {ErrorMessageKey} notesErrorMessageKey - Clave de `common:errors.*` de la lista.
 * @property {ViewState} notesViewState - Estado de la lista.
 * @property {number} pageNumber - Pagina actual, desde 1.
 * @property {Nullable<string>} serverErrorKey - Clave completa del error al guardar.
 * @property {number} totalCount - Notas del cliente en total.
 */
export interface CustomerNotesViewModel {
  readonly form: UseFormReturn<CustomerNoteValues>;
  readonly handleNextPage: () => void;
  readonly handlePreviousPage: () => void;
  readonly handleRetry: () => void;
  readonly handleSubmit: (event?: BaseSyntheticEvent) => Promise<void>;
  readonly hasNextPage: boolean;
  readonly hasPreviousPage: boolean;
  readonly isReadOnly: boolean;
  readonly isSubmitting: boolean;
  readonly noteRows: readonly CustomerNoteRow[];
  readonly notesErrorMessageKey: ErrorMessageKey;
  readonly notesViewState: ViewState;
  readonly pageNumber: number;
  readonly serverErrorKey: Nullable<string>;
  readonly totalCount: number;
}
