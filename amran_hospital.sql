-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Dec 11, 2026 at 11:31 AM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.0.30

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `amran_hospital`
--

-- --------------------------------------------------------

--
-- Table structure for table `appointments`
--

CREATE TABLE `appointments` (
  `id` varchar(36) NOT NULL,
  `patient_id` varchar(36) NOT NULL,
  `doctor_id` varchar(36) NOT NULL,
  `service_id` varchar(36) NOT NULL,
  `starts_at` varchar(35) NOT NULL,
  `ends_at` varchar(35) NOT NULL,
  `status` enum('requested','confirmed','checked_in','completed','cancelled') NOT NULL,
  `reason` text DEFAULT NULL,
  `created_by` varchar(36) DEFAULT NULL,
  `created_at` varchar(35) NOT NULL,
  `updated_at` varchar(35) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `appointments`
--

INSERT INTO `appointments` (`id`, `patient_id`, `doctor_id`, `service_id`, `starts_at`, `ends_at`, `status`, `reason`, `created_by`, `created_at`, `updated_at`) VALUES
('a9d4b2ee-e111-4edc-8fa3-9f6f23cffc12', '108a4420-c059-40e1-90a5-43b9e1d8ab6f', '8fd2e3e0-18b8-4a16-a019-69d128fd2714', '9531b8f2-4c87-4e1d-8aed-08a6a53f7bd7', '2026-12-09T12:42:00.000Z', '2026-12-09T13:27:00.000Z', 'requested', '', '0dedd43b-e865-40a8-934b-ccd1b0d8fa62', '2026-12-07T09:43:08.160Z', '2026-12-07T09:43:08.160Z'),
('feecdf6f-5ad1-43cb-a298-a702f6b3dad0', '78c58126-19ce-4488-ab83-2259fa8670f8', '8fd2e3e0-18b8-4a16-a019-69d128fd2714', '798bd33e-0451-49e7-8bc0-1a1924516af1', '2026-12-12T16:52:00.000Z', '2026-12-12T17:22:00.000Z', 'requested', '', '1a1af2a1-a499-4596-abf0-c88403de0116', '2026-12-09T13:52:10.831Z', '2026-12-09T13:52:10.832Z');

-- --------------------------------------------------------

--
-- Table structure for table `audit_events`
--

CREATE TABLE `audit_events` (
  `id` varchar(36) NOT NULL,
  `actor_id` varchar(36) DEFAULT NULL,
  `event_type` varchar(100) NOT NULL,
  `target_type` varchar(50) DEFAULT NULL,
  `target_id` varchar(36) DEFAULT NULL,
  `metadata` text NOT NULL,
  `created_at` varchar(35) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `audit_events`
--

INSERT INTO `audit_events` (`id`, `actor_id`, `event_type`, `target_type`, `target_id`, `metadata`, `created_at`) VALUES
('0023c085-6bd8-442f-ae49-d8f6978793df', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'auth.logout', 'user', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', '{}', '2026-12-09T13:49:18.380Z'),
('0047930b-cd04-46a3-84e6-f7e93233bcf1', NULL, 'auth.login_failed', NULL, NULL, '{}', '2026-11-14T14:31:28.137Z'),
('0056bec1-0e30-4be4-8639-c7c46d3512ab', NULL, 'auth.login', 'user', 'f99ef23e-a7d6-4027-903b-d72963d5a77d', '{}', '2026-11-14T14:34:24.030Z'),
('007361ff-6a80-42b8-b0fd-7cfdac5f0e99', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'auth.login', 'user', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', '{}', '2026-12-08T09:09:16.998Z'),
('04e2685f-f5b6-415a-8afd-2521ee4f7b68', '62144184-dca7-4d60-a522-f185e59c2108', 'clinical.patient_records_accessed', 'patient', '3fdca423-9843-4980-a229-27b45ed481bb', '{}', '2026-12-10T08:19:35.353Z'),
('04ef4735-1ef2-44a9-946a-fc5cbae0e937', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'appointment.list_accessed', 'appointment', NULL, '{}', '2026-12-10T08:15:38.870Z'),
('06eca855-c3b4-4d73-a807-ad4f1eee66f2', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'auth.login', 'user', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', '{}', '2026-12-04T11:47:28.941Z'),
('080a0c24-481c-401f-93dd-f2083336b102', NULL, 'auth.login_failed', NULL, NULL, '{}', '2026-12-04T11:48:39.090Z'),
('095c5c3c-02f9-431e-96c0-a4ec37c0a745', '1a1af2a1-a499-4596-abf0-c88403de0116', 'appointment.created', 'appointment', 'feecdf6f-5ad1-43cb-a298-a702f6b3dad0', '{}', '2026-12-09T13:52:10.843Z'),
('0ab55237-3a1f-4f61-9e6c-5830e3d3dd3a', '62144184-dca7-4d60-a522-f185e59c2108', 'auth.logout', 'user', '62144184-dca7-4d60-a522-f185e59c2108', '{}', '2026-12-07T09:45:09.934Z'),
('0be1e6a3-ba31-4b2e-9b8d-0b553e8ffd53', '62144184-dca7-4d60-a522-f185e59c2108', 'auth.login', 'user', '62144184-dca7-4d60-a522-f185e59c2108', '{}', '2026-12-08T12:20:41.624Z'),
('0d280e21-2b5c-48b2-a3a0-f2e819802325', '62144184-dca7-4d60-a522-f185e59c2108', 'account.registered', 'user', '62144184-dca7-4d60-a522-f185e59c2108', '{}', '2026-12-04T11:48:14.753Z'),
('0f0690e1-0fb9-41fc-a51e-6751e0d87063', '62144184-dca7-4d60-a522-f185e59c2108', 'clinical.patient_records_accessed', 'patient', '3fdca423-9843-4980-a229-27b45ed481bb', '{}', '2026-12-08T12:22:46.487Z'),
('11c765f5-193b-4e06-b22a-d41f7f376a10', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'auth.login', 'user', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', '{}', '2026-12-08T12:31:41.251Z'),
('1465dda4-a27c-4b85-9370-439281a0fae6', '62144184-dca7-4d60-a522-f185e59c2108', 'auth.logout', 'user', '62144184-dca7-4d60-a522-f185e59c2108', '{}', '2026-12-07T09:39:53.781Z'),
('166219af-5993-42a2-823b-e42659b2dea5', '62144184-dca7-4d60-a522-f185e59c2108', 'auth.login', 'user', '62144184-dca7-4d60-a522-f185e59c2108', '{}', '2026-12-08T12:33:56.675Z'),
('176072ae-d97c-42a8-9bbd-e7599458a004', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'auth.logout', 'user', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', '{}', '2026-12-08T12:20:26.718Z'),
('17f606db-47d9-4336-a5fd-47f103bc222c', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-08T09:09:30.039Z'),
('18636c10-cbb7-412d-a0d9-b228861a8f3a', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'appointment.list_accessed', 'appointment', NULL, '{}', '2026-12-09T13:49:15.499Z'),
('1cad2adf-359a-414c-bbfb-9e4cd8998955', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-10T08:32:00.455Z'),
('1cd3c52d-7692-4d1a-9603-e5211534473d', '1a1af2a1-a499-4596-abf0-c88403de0116', 'auth.password_reset', 'user', '1a1af2a1-a499-4596-abf0-c88403de0116', '{}', '2026-12-09T13:50:21.116Z'),
('1f99887e-c470-4ec5-bc70-56f1118cd429', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'auth.logout', 'user', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', '{}', '2026-12-08T12:19:23.590Z'),
('1fd27b68-acba-4e26-8df4-59453d9a6e30', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'appointment.list_accessed', 'appointment', NULL, '{}', '2026-12-07T09:47:38.144Z'),
('204c7cf1-7d56-4725-993d-4118f9ca2aee', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-06T12:34:38.962Z'),
('20d1a6da-8c2b-4bc4-8b1e-58fe58b16b73', '62144184-dca7-4d60-a522-f185e59c2108', 'clinical.patient_records_accessed', 'patient', '3fdca423-9843-4980-a229-27b45ed481bb', '{}', '2026-12-08T12:38:10.296Z'),
('225d2296-1427-4101-9c01-654cc7be457b', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-07T09:47:37.697Z'),
('22bc4018-f937-4afe-9f62-ffdd989df960', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-08T12:28:55.868Z'),
('23470cf2-36dd-4e8a-929d-936a676618f0', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'appointment.list_accessed', 'appointment', NULL, '{}', '2026-12-08T12:18:41.890Z'),
('239410be-ff3b-4486-88ef-c8b6a63c962a', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'auth.logout', 'user', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', '{}', '2026-12-08T12:32:26.820Z'),
('23a85844-f23f-4242-9034-c03b15d09b11', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'appointment.list_accessed', 'appointment', NULL, '{}', '2026-12-06T12:35:34.364Z'),
('2550de9e-b335-405e-990c-6da67cfcdec0', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'appointment.list_accessed', 'appointment', NULL, '{}', '2026-12-10T08:15:39.846Z'),
('26ee9e91-c939-4ea7-adf9-41f06d5ac9a8', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-10T08:15:38.859Z'),
('28670a86-c2cf-41d5-b146-ff260d135a19', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'auth.logout', 'user', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', '{}', '2026-12-10T09:55:20.228Z'),
('34025eab-acf2-4a0d-abc5-2243bf5221e6', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-08T12:36:57.252Z'),
('3531fde2-043e-4dc8-a480-f45aa76f8039', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'user.activated', 'user', '1a1af2a1-a499-4596-abf0-c88403de0116', '{}', '2026-12-08T12:36:54.314Z'),
('35857c82-f419-40fb-ba9e-a9e9e6dd185d', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'auth.login', 'user', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', '{}', '2026-12-08T12:36:37.267Z'),
('38b42388-c826-494d-9c53-318293789d7c', NULL, 'auth.login_failed', NULL, NULL, '{}', '2026-12-08T12:28:50.727Z'),
('39096e97-7d91-4946-91ef-e5988090c54e', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-09T13:49:15.493Z'),
('3af81a23-5115-48f8-842c-cfd9e9eb2e86', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'auth.logout', 'user', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', '{}', '2026-12-08T12:37:51.287Z'),
('3d9e0753-5297-4636-9c47-5515ad1dcff7', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-08T08:24:28.860Z'),
('3dd26f82-ae7e-4663-a9ef-d39860d9f537', '1a1af2a1-a499-4596-abf0-c88403de0116', 'auth.password_reset_requested', 'user', '1a1af2a1-a499-4596-abf0-c88403de0116', '{}', '2026-12-09T13:50:05.311Z'),
('3dda8c77-cf3e-4f88-a2f8-33b5d785a013', '62144184-dca7-4d60-a522-f185e59c2108', 'auth.password_reset', 'user', '62144184-dca7-4d60-a522-f185e59c2108', '{}', '2026-12-08T08:23:32.151Z'),
('3e80918e-be55-48ab-a02d-82299ecd43c2', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'auth.login', 'user', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', '{}', '2026-12-04T11:58:32.248Z'),
('3eaeac95-97a2-436c-8c40-3de17047a631', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'auth.logout', 'user', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', '{}', '2026-12-07T09:48:33.705Z'),
('4154daa5-ac9c-4044-8bd1-229464859fa7', '62144184-dca7-4d60-a522-f185e59c2108', 'auth.logout', 'user', '62144184-dca7-4d60-a522-f185e59c2108', '{}', '2026-12-08T12:22:52.497Z'),
('419cbdea-33f8-4f30-bce6-c02fb8d18896', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'auth.password_reset', 'user', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', '{}', '2026-12-07T09:45:59.115Z'),
('45b4f31c-a79f-4cd8-ae9a-366b1e4aebec', '62144184-dca7-4d60-a522-f185e59c2108', 'auth.login', 'user', '62144184-dca7-4d60-a522-f185e59c2108', '{}', '2026-12-04T11:48:52.648Z'),
('46943c80-3aa8-4abe-a26e-8bbaf5f3d5dd', '62144184-dca7-4d60-a522-f185e59c2108', 'auth.password_reset_requested', 'user', '62144184-dca7-4d60-a522-f185e59c2108', '{}', '2026-12-07T09:44:04.873Z'),
('477d4165-4d2f-48a9-aeb7-19a818f6f272', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-08T12:31:41.417Z'),
('4984501a-b656-49b9-a635-0d99673d1a26', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'appointment.list_accessed', 'appointment', NULL, '{}', '2026-12-08T12:28:55.879Z'),
('4a366416-dc96-4e54-a804-5438f84b7e69', '62144184-dca7-4d60-a522-f185e59c2108', 'clinical.patient_records_accessed', 'patient', '3fdca423-9843-4980-a229-27b45ed481bb', '{}', '2026-12-08T12:33:56.925Z'),
('4b07ba4c-4d6b-4759-8c42-17214bd305f5', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'appointment.list_accessed', 'appointment', NULL, '{}', '2026-12-07T09:47:32.669Z'),
('4b1a285c-de96-469a-b47c-dc8a6794200a', '1a1af2a1-a499-4596-abf0-c88403de0116', 'auth.login', 'user', '1a1af2a1-a499-4596-abf0-c88403de0116', '{}', '2026-12-09T13:50:36.292Z'),
('4e88b8a8-b3ed-43e5-a1c9-2c6629f50393', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-10T08:14:27.441Z'),
('4f994bfd-9cb3-466d-b975-ea8f9a354ddc', '1a1af2a1-a499-4596-abf0-c88403de0116', 'clinical.patient_records_accessed', 'patient', '78c58126-19ce-4488-ab83-2259fa8670f8', '{}', '2026-12-06T12:39:00.675Z'),
('5054eccd-7f02-44f1-ad37-65931c82ec37', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-09T13:54:52.118Z'),
('53149aa9-cd4a-4739-80b3-9a8503561fc5', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-06T12:34:17.751Z'),
('53e6b3d2-9ff4-46bf-8406-0f2cc2256323', '1a1af2a1-a499-4596-abf0-c88403de0116', 'clinical.patient_records_accessed', 'patient', '78c58126-19ce-4488-ab83-2259fa8670f8', '{}', '2026-12-09T13:50:36.644Z'),
('54026a12-91e8-442b-8d5b-320f1594fb59', NULL, 'auth.login', 'user', 'f99ef23e-a7d6-4027-903b-d72963d5a77d', '{}', '2026-11-14T15:52:15.428Z'),
('544f2a14-d555-45b7-b0b5-2b553177a8b6', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'doctor.schedule_created', 'schedule', 'cc365cb3-9921-481d-bdea-8dba4c948971', '{}', '2026-12-08T12:37:45.439Z'),
('588e9df2-e3f5-4114-846b-fe48ba3dab83', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-08T12:18:41.883Z'),
('58bd0467-f30e-4b20-8189-b1372a9a2ea7', '736f00c1-6f22-487d-8f21-d93bf8204374', 'auth.login', 'user', '736f00c1-6f22-487d-8f21-d93bf8204374', '{}', '2026-12-08T12:31:08.324Z'),
('59ed5568-d60f-42e1-94ac-7441741ee0f6', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'auth.password_reset_requested', 'user', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', '{}', '2026-12-08T08:23:57.294Z'),
('5aba141b-a571-4b1b-a3c9-94147fc5badd', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'user.activated', 'user', '6478d1e6-0e00-450c-b68d-bb10b0c587b2', '{}', '2026-12-09T13:55:05.357Z'),
('5dee8060-eb5d-4701-ba18-4c9136079ddb', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'appointment.list_accessed', 'appointment', NULL, '{}', '2026-12-09T13:45:31.122Z'),
('6111bf70-638a-4b3f-bec9-1ab38f0d2a55', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-08T12:20:22.728Z'),
('611382f6-f964-4f9a-8af1-2ccea6581ade', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'auth.logout', 'user', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', '{}', '2026-12-08T08:50:38.336Z'),
('640d05bb-4341-4edf-9dbd-ef2543c70c82', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'user.activated', 'user', '0dedd43b-e865-40a8-934b-ccd1b0d8fa62', '{}', '2026-12-08T12:36:57.221Z'),
('64b0b269-333c-4049-8509-eef7c3042412', '1a1af2a1-a499-4596-abf0-c88403de0116', 'clinical.patient_records_accessed', 'patient', '78c58126-19ce-4488-ab83-2259fa8670f8', '{}', '2026-12-06T12:40:36.325Z'),
('65162043-32b2-4add-8271-3a234be21b1c', '62144184-dca7-4d60-a522-f185e59c2108', 'auth.password_reset', 'user', '62144184-dca7-4d60-a522-f185e59c2108', '{}', '2026-12-07T09:44:23.137Z'),
('6709aeca-c4f4-4db1-b244-2d7eb6a1526b', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-10T08:15:04.188Z'),
('68493420-fcb9-4ea4-b34d-eaae3361508f', '736f00c1-6f22-487d-8f21-d93bf8204374', 'auth.logout', 'user', '736f00c1-6f22-487d-8f21-d93bf8204374', '{}', '2026-12-08T12:31:27.155Z'),
('692ae37e-e575-4930-b06a-a96ecf435e00', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-08T09:09:33.199Z'),
('699337ec-4c21-4200-890c-24c4d596b4b1', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'appointment.list_accessed', 'appointment', NULL, '{}', '2026-12-09T13:49:15.966Z'),
('69f5b281-d787-41df-876d-27a1d8ea2552', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-08T09:09:34.507Z'),
('6b7cf195-c731-4f00-8876-59eff800f535', NULL, 'admin.bootstrap_created', 'user', 'd315d2b2-e860-4a71-95f7-08a0c9cad6cf', '{}', '2026-11-14T13:51:16.952Z'),
('6e41bbb1-2f0b-485c-bad1-f5559bd43c4f', '1a1af2a1-a499-4596-abf0-c88403de0116', 'account.registered', 'user', '1a1af2a1-a499-4596-abf0-c88403de0116', '{}', '2026-12-06T12:38:47.243Z'),
('6e59836b-8739-4506-9c63-ab017bfe3071', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'appointment.list_accessed', 'appointment', NULL, '{}', '2026-12-08T09:09:17.136Z'),
('7021212a-5ea5-41bc-b5cc-a2020a3e2951', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'appointment.list_accessed', 'appointment', NULL, '{}', '2026-12-07T09:47:37.336Z'),
('703bf62f-2d02-4321-8839-a2f5e0916229', '62144184-dca7-4d60-a522-f185e59c2108', 'auth.logout', 'user', '62144184-dca7-4d60-a522-f185e59c2108', '{}', '2026-12-08T12:36:25.585Z'),
('709c8454-6909-4ca6-a258-1777304accc6', '62144184-dca7-4d60-a522-f185e59c2108', 'auth.password_reset', 'user', '62144184-dca7-4d60-a522-f185e59c2108', '{}', '2026-12-10T08:18:42.058Z'),
('71728e23-9421-4bf7-9fe9-962523c83bf0', NULL, 'auth.login_failed', NULL, NULL, '{}', '2026-12-04T11:48:42.622Z'),
('7353aa43-61cb-43e7-a459-5986b0aa3ce6', NULL, 'auth.login_failed', NULL, NULL, '{}', '2026-11-14T14:21:32.156Z'),
('742e165f-8788-4a72-929e-43e53ce4cc7e', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'auth.login', 'user', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', '{}', '2026-12-10T08:14:27.158Z'),
('7450dd75-fd1c-43db-86a7-4eca0fac4f77', '736f00c1-6f22-487d-8f21-d93bf8204374', 'auth.login', 'user', '736f00c1-6f22-487d-8f21-d93bf8204374', '{}', '2026-12-08T12:30:49.149Z'),
('752c4951-b37d-446d-b97d-dee73139f8f7', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-07T09:47:32.658Z'),
('7573bd18-b822-4feb-9b00-fc6a971d01b7', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'user.deactivated', 'user', '62144184-dca7-4d60-a522-f185e59c2108', '{}', '2026-12-06T12:34:32.487Z'),
('763d6e09-ae96-4a76-b183-4b32cc422c27', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'appointment.list_accessed', 'appointment', NULL, '{}', '2026-12-10T08:14:27.458Z'),
('7849b1ba-2940-4fc9-99c8-e4471a7f511a', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'user.deactivated', 'user', '0dedd43b-e865-40a8-934b-ccd1b0d8fa62', '{}', '2026-12-08T09:09:30.024Z'),
('78aba2fd-d158-41cb-bf90-6b756133026f', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'appointment.list_accessed', 'appointment', NULL, '{}', '2026-12-09T13:44:55.251Z'),
('7bb38b09-c7e9-4bf1-96f7-dd8a7ec9ecf8', '736f00c1-6f22-487d-8f21-d93bf8204374', 'auth.logout', 'user', '736f00c1-6f22-487d-8f21-d93bf8204374', '{}', '2026-12-08T12:30:49.161Z'),
('7c701861-57cd-483d-9d80-33bc10550d03', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'appointment.list_accessed', 'appointment', NULL, '{}', '2026-12-10T08:15:33.374Z'),
('7fac3f29-8e91-4143-a32d-b15ed9279965', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'appointment.list_accessed', 'appointment', NULL, '{}', '2026-12-10T08:15:04.190Z'),
('820f13ef-07b0-4655-b44e-f89856a861d6', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'auth.password_reset', 'user', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', '{}', '2026-12-08T08:24:09.991Z'),
('82d39dcf-2993-4312-bfc1-000570190a36', '0dedd43b-e865-40a8-934b-ccd1b0d8fa62', 'auth.password_reset', 'user', '0dedd43b-e865-40a8-934b-ccd1b0d8fa62', '{}', '2026-12-07T09:42:00.214Z'),
('83527d04-c186-4f20-bd64-c20b98bd9888', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'appointment.list_accessed', 'appointment', NULL, '{}', '2026-12-07T09:47:37.705Z'),
('836ebba0-351e-4079-8b08-47145fc67f1a', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-06T12:34:32.531Z'),
('840e666a-2596-41b5-9063-41ca1cf72f56', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-10T08:15:33.378Z'),
('8552e68a-ddba-4138-bd87-7f8b94447599', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'appointment.list_accessed', 'appointment', NULL, '{}', '2026-12-07T09:46:10.348Z'),
('85d62a50-c54b-478b-9156-82773dc9b7e6', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.detail_accessed', 'patient', '78c58126-19ce-4488-ab83-2259fa8670f8', '{}', '2026-12-08T09:09:39.609Z'),
('865389dc-12af-476e-92ce-20e5da13ab10', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-08T09:09:17.132Z'),
('86d3af22-bd92-4554-94e8-2c20856c8e38', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-08T12:36:54.346Z'),
('88592672-35ef-4b08-a4d8-6db8b04f3ddf', NULL, 'auth.login_failed', NULL, NULL, '{}', '2026-12-04T11:58:18.696Z'),
('89489d32-1320-4913-b386-fd2602468a37', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'user.deactivated', 'user', '0dedd43b-e865-40a8-934b-ccd1b0d8fa62', '{}', '2026-12-06T12:34:37.414Z'),
('8a114d9e-57f5-4a62-9a7a-12c96a344910', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-09T13:53:51.134Z'),
('8aaf3442-a6a7-43ec-b2bf-ce9329e773c6', '62144184-dca7-4d60-a522-f185e59c2108', 'auth.login', 'user', '62144184-dca7-4d60-a522-f185e59c2108', '{}', '2026-12-10T08:18:57.140Z'),
('8c03c4ad-3b54-41a8-8e7a-c228c6ff2342', '0dedd43b-e865-40a8-934b-ccd1b0d8fa62', 'clinical.patient_records_accessed', 'patient', '108a4420-c059-40e1-90a5-43b9e1d8ab6f', '{}', '2026-12-07T09:42:15.001Z'),
('8e60696e-f846-476d-be8d-71034217eef6', '62144184-dca7-4d60-a522-f185e59c2108', 'clinical.patient_records_accessed', 'patient', '3fdca423-9843-4980-a229-27b45ed481bb', '{}', '2026-12-10T08:18:57.465Z'),
('8fa5dde5-b86b-43d7-851c-306878a0c29e', NULL, 'admin.bootstrap_created', 'user', 'b81d86ca-6380-47da-81ca-a90fcfa1fff7', '{}', '2026-11-14T14:27:37.915Z'),
('90e065b7-57ff-4c6f-9025-2fb482a3e72b', '0dedd43b-e865-40a8-934b-ccd1b0d8fa62', 'auth.password_reset_requested', 'user', '0dedd43b-e865-40a8-934b-ccd1b0d8fa62', '{}', '2026-12-07T09:41:37.062Z'),
('93d34cdd-b5d4-4d74-8496-f79117e19659', NULL, 'auth.login_failed', NULL, NULL, '{}', '2026-12-10T08:18:01.819Z'),
('946a4441-8018-44d1-a161-df04fe5b601b', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'appointment.list_accessed', 'appointment', NULL, '{}', '2026-12-09T13:53:51.141Z'),
('96d0243b-5493-475c-8c30-e99734e72461', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-10T08:15:39.831Z'),
('96d91e31-54e6-4bf4-a051-4c5e3a827d52', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'appointment.list_accessed', 'appointment', NULL, '{}', '2026-12-10T08:15:40.058Z'),
('96dc28ec-3b6c-413d-891b-68bdee155dc6', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-07T09:47:34.307Z'),
('999e5602-5898-4a48-8142-a273ebf8f67f', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'auth.logout', 'user', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', '{}', '2026-12-08T12:30:29.630Z'),
('9db2fcd7-580b-477e-bc82-0b4338397a3e', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'user.activated', 'user', '0dedd43b-e865-40a8-934b-ccd1b0d8fa62', '{}', '2026-12-06T12:34:40.334Z'),
('9dc9c857-ee00-4950-b637-d45995a0b118', '736f00c1-6f22-487d-8f21-d93bf8204374', 'appointment.list_accessed', 'appointment', NULL, '{}', '2026-12-08T12:31:08.423Z'),
('9e6618ad-3e4c-4862-9000-1521b4a10215', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'appointment.list_accessed', 'appointment', NULL, '{}', '2026-12-07T09:47:37.908Z'),
('a0e87018-3075-474e-9212-4ab136dda11b', NULL, 'auth.login_failed', NULL, NULL, '{}', '2026-12-04T11:48:43.855Z'),
('a30ae098-b10f-47b4-b551-0be9163b80c0', NULL, 'auth.logout', 'user', 'f99ef23e-a7d6-4027-903b-d72963d5a77d', '{}', '2026-11-14T15:52:27.826Z'),
('a334c86b-ddf6-4b26-a781-464cee6a91a0', '62144184-dca7-4d60-a522-f185e59c2108', 'auth.login_blocked', 'user', '62144184-dca7-4d60-a522-f185e59c2108', '{}', '2026-12-08T12:19:39.302Z'),
('a47b4e93-feff-4ad2-976f-b8b549fccc0a', NULL, 'admin.bootstrap_created', 'user', 'f99ef23e-a7d6-4027-903b-d72963d5a77d', '{}', '2026-11-14T14:33:17.120Z'),
('a5a04c42-3445-4181-833c-ca36dfc76f95', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'user.deactivated', 'user', '6478d1e6-0e00-450c-b68d-bb10b0c587b2', '{}', '2026-12-09T13:54:52.076Z'),
('a63c55ca-4d34-423a-aa8d-554d763fe8af', '62144184-dca7-4d60-a522-f185e59c2108', 'auth.password_reset_requested', 'user', '62144184-dca7-4d60-a522-f185e59c2108', '{}', '2026-12-10T08:18:27.126Z'),
('a95a179b-d593-4ad4-8f26-d0678c867a17', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-06T12:34:37.456Z'),
('ac4df6cc-ade2-45bf-afc0-769d7e95c974', '62144184-dca7-4d60-a522-f185e59c2108', 'auth.password_reset_requested', 'user', '62144184-dca7-4d60-a522-f185e59c2108', '{}', '2026-12-08T08:23:08.469Z'),
('ae2b75a2-9008-4ed7-8fed-0cfcabdf7ca8', NULL, 'auth.login_failed', NULL, NULL, '{}', '2026-12-09T13:52:49.741Z'),
('b0a7fb67-1be0-4d01-b6a7-cbce6d23b681', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-09T13:44:55.237Z'),
('b3ee94e7-2b85-4253-885e-d751a742034d', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-09T13:45:31.104Z'),
('b3f0a6fc-814e-440a-9858-a65da85f4739', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-07T09:47:37.905Z'),
('b6029825-12cf-41c3-9c42-67d98f809c15', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-07T09:47:34.089Z'),
('b685ab1c-1481-4939-ad9d-289bf63a7cad', '6478d1e6-0e00-450c-b68d-bb10b0c587b2', 'auth.logout', 'user', '6478d1e6-0e00-450c-b68d-bb10b0c587b2', '{}', '2026-12-08T12:33:38.869Z'),
('b7c95dd8-0e3e-45d5-944d-410ac449d6ee', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-07T09:46:10.343Z'),
('b97c0b5d-9459-46d1-b65c-fb4cf5c238f8', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'auth.logout', 'user', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', '{}', '2026-12-06T12:35:36.152Z'),
('ba6879d0-d3c7-4906-9eaa-2112337c8538', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'auth.login', 'user', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', '{}', '2026-12-10T08:32:00.257Z'),
('ba9d714b-febf-4946-abeb-9232f79940c6', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'user.activated', 'user', '62144184-dca7-4d60-a522-f185e59c2108', '{}', '2026-12-06T12:34:38.932Z'),
('bb391aa9-aea4-4d43-9706-3ef8d76cf986', NULL, 'auth.login_failed', NULL, NULL, '{}', '2026-12-07T09:44:34.088Z'),
('bd49ea6e-9ee5-4fae-a2e3-9ccfe0c86f92', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'appointment.list_accessed', 'appointment', NULL, '{}', '2026-12-08T12:31:41.423Z'),
('be4c2a6a-feef-4a77-8284-4cc1f9778347', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-07T09:47:38.132Z'),
('bfd54aa5-985c-49a1-a41f-7f7bcf4d0dd4', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-09T13:55:05.403Z'),
('c3d6c415-ee93-4a67-b2a6-b62978589df5', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'appointment.list_accessed', 'appointment', NULL, '{}', '2026-12-08T12:20:16.023Z'),
('c4c7ee28-56dd-4b6d-a59e-3cfe398fd585', '62144184-dca7-4d60-a522-f185e59c2108', 'clinical.patient_records_accessed', 'patient', '3fdca423-9843-4980-a229-27b45ed481bb', '{}', '2026-12-08T12:20:41.900Z'),
('c78bb59f-7b16-49bf-a85b-19304d20d1a1', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'auth.login', 'user', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', '{}', '2026-12-08T12:28:55.564Z'),
('c83d96a1-3f48-4dec-aaf3-a7a0cdb054a9', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'admin.bootstrap_created', 'user', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', '{}', '2026-12-04T11:47:09.240Z'),
('c859f5e8-00bb-4c84-bd2e-bcb8049ede63', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-09T13:54:05.438Z'),
('cc57d45f-5c1c-4b79-ab4b-e09e904c4dd2', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'auth.login', 'user', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', '{}', '2026-12-08T12:18:41.662Z'),
('cd18be61-eef2-4c53-bb92-ff564eefe404', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'user.staff_created', 'user', '6478d1e6-0e00-450c-b68d-bb10b0c587b2', '{\"role\":\"doctor\"}', '2026-12-08T12:32:23.019Z'),
('ce53968f-8bf7-4b9e-ab04-0bc74a9106a3', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-09T13:54:04.374Z'),
('ceac0e4e-1f92-4c58-97bc-e8669249175b', NULL, 'auth.login_failed', NULL, NULL, '{}', '2026-11-14T14:21:27.429Z'),
('ced0d282-312a-4561-8a35-7e08c56b7abf', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'auth.password_reset_requested', 'user', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', '{}', '2026-12-07T09:45:33.779Z'),
('cf8850b3-cbd0-4202-bf44-bb7a47069c82', '0dedd43b-e865-40a8-934b-ccd1b0d8fa62', 'auth.logout', 'user', '0dedd43b-e865-40a8-934b-ccd1b0d8fa62', '{}', '2026-12-07T09:43:39.539Z'),
('cfb1fca8-74f4-4850-a41b-3e3954eb222d', NULL, 'auth.login_failed', NULL, NULL, '{}', '2026-12-07T09:39:36.625Z'),
('d0ff2978-fdb8-4065-804c-6eb24e7cf362', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'appointment.list_accessed', 'appointment', NULL, '{}', '2026-12-10T08:32:00.457Z'),
('d2931f30-9bd1-4603-9448-6897f56cf25f', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'user.activated', 'user', '62144184-dca7-4d60-a522-f185e59c2108', '{}', '2026-12-08T12:20:22.695Z'),
('d6467a2d-5d22-43c9-9d61-474351131ea9', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'auth.login', 'user', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', '{}', '2026-12-08T08:24:28.452Z'),
('d7114f2a-fb3c-48c3-9924-dbf128124587', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-08T12:36:37.421Z'),
('d7c6befb-b6a4-444c-9712-f8e01396e0c5', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'auth.login', 'user', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', '{}', '2026-12-07T09:46:10.069Z'),
('d87b53d6-a232-4159-a3c7-439ac2021f82', '62144184-dca7-4d60-a522-f185e59c2108', 'patient.profile_updated', 'patient', '3fdca423-9843-4980-a229-27b45ed481bb', '{}', '2026-12-08T12:22:20.006Z'),
('d8b59fd1-020d-4d3b-8488-72e2a1ffeef8', '0dedd43b-e865-40a8-934b-ccd1b0d8fa62', 'auth.login', 'user', '0dedd43b-e865-40a8-934b-ccd1b0d8fa62', '{}', '2026-12-07T09:42:14.892Z'),
('d91ecb6f-0d1a-4a2b-b6df-8b019ed71dc0', '0dedd43b-e865-40a8-934b-ccd1b0d8fa62', 'auth.login', 'user', '0dedd43b-e865-40a8-934b-ccd1b0d8fa62', '{}', '2026-11-14T15:53:13.531Z'),
('da73f4f3-fda3-457d-b7c7-8e5d228e4948', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'auth.login', 'user', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', '{}', '2026-12-09T13:44:54.872Z'),
('dd7ad78a-ed4c-4ff3-ab6e-3388fc390524', '62144184-dca7-4d60-a522-f185e59c2108', 'auth.login', 'user', '62144184-dca7-4d60-a522-f185e59c2108', '{}', '2026-12-07T09:45:09.918Z'),
('de00d918-0e3f-41eb-a615-005fc84bb179', '62144184-dca7-4d60-a522-f185e59c2108', 'auth.login', 'user', '62144184-dca7-4d60-a522-f185e59c2108', '{}', '2026-12-07T09:39:44.770Z'),
('de0dcc7c-5f07-450a-b0a7-b4c83ee04cb8', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'auth.login', 'user', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', '{}', '2026-12-09T13:53:50.950Z'),
('de4d1f80-2f35-44f9-80db-77ca09ff7dd9', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'appointment.list_accessed', 'appointment', NULL, '{}', '2026-12-08T08:24:28.862Z'),
('de50c333-94bb-4201-893c-b505c3577959', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-09T13:49:15.961Z'),
('df0016d1-d484-4648-a1fb-918cf1670384', '736f00c1-6f22-487d-8f21-d93bf8204374', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-08T12:31:08.423Z'),
('e31b1d70-97f3-4443-af3f-585b8e88c6af', '62144184-dca7-4d60-a522-f185e59c2108', 'auth.logout', 'user', '62144184-dca7-4d60-a522-f185e59c2108', '{}', '2026-12-04T11:57:59.397Z'),
('e332606a-255f-4009-8e71-bc92f849be54', '1a1af2a1-a499-4596-abf0-c88403de0116', 'auth.login', 'user', '1a1af2a1-a499-4596-abf0-c88403de0116', '{}', '2026-12-06T12:39:00.412Z'),
('e3c5225d-3410-4af9-a6fd-23e6fcb4874a', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'auth.login', 'user', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', '{}', '2026-12-08T12:20:15.884Z'),
('e4ef780c-657e-4d3e-a745-94a38a7cbfc5', '0dedd43b-e865-40a8-934b-ccd1b0d8fa62', 'account.registered', 'user', '0dedd43b-e865-40a8-934b-ccd1b0d8fa62', '{}', '2026-11-14T15:52:57.065Z'),
('e66f737c-d4bf-458f-8ad9-4697f5986b95', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-10T08:15:40.057Z'),
('e81471ce-84e0-4cc8-9eb9-1fe1d4c4b271', '1a1af2a1-a499-4596-abf0-c88403de0116', 'clinical.patient_records_accessed', 'patient', '78c58126-19ce-4488-ab83-2259fa8670f8', '{}', '2026-12-09T13:52:14.266Z'),
('e85bd4b4-d189-49c2-8dfc-dbbe3ec8b806', '6478d1e6-0e00-450c-b68d-bb10b0c587b2', 'auth.login', 'user', '6478d1e6-0e00-450c-b68d-bb10b0c587b2', '{}', '2026-12-08T12:32:44.868Z'),
('e9cd657c-9c3e-44e6-a4dc-3c8e69b07d4b', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'user.deactivated', 'user', '6478d1e6-0e00-450c-b68d-bb10b0c587b2', '{}', '2026-12-09T13:54:04.327Z'),
('ea0ccfad-5e02-4c2c-8e6c-812b90fa1700', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'user.deactivated', 'user', '1a1af2a1-a499-4596-abf0-c88403de0116', '{}', '2026-12-08T09:09:34.492Z'),
('ec672ce5-221e-487b-b278-8e73d4d1babe', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'auth.login', 'user', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', '{}', '2026-12-06T12:34:17.484Z'),
('ec980679-7f63-4010-85e9-dc0a7b8862f3', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'appointment.list_accessed', 'appointment', NULL, '{}', '2026-12-08T12:36:37.447Z'),
('ee20ff41-520c-4489-908e-40eb12b75f3f', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'auth.logout', 'user', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', '{}', '2026-12-08T12:10:28.528Z'),
('ef742231-0d6e-49ca-8ed3-05cd7a8d7b98', '62144184-dca7-4d60-a522-f185e59c2108', 'clinical.patient_records_accessed', 'patient', '3fdca423-9843-4980-a229-27b45ed481bb', '{}', '2026-12-07T09:39:45.094Z'),
('ef9a7eab-8a00-4d97-bc85-1f56288b2a4b', '1a1af2a1-a499-4596-abf0-c88403de0116', 'auth.logout', 'user', '1a1af2a1-a499-4596-abf0-c88403de0116', '{}', '2026-12-09T13:52:25.048Z'),
('f07b2b1d-5b78-44eb-8fe6-16ff0273edce', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-07T09:47:37.332Z'),
('f0d6fa19-3ba7-4faa-93b8-9934c426bdc2', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-08T12:20:16.021Z'),
('f1b3726a-81b3-41ba-9f9d-36d80cb1f69c', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'auth.logout', 'user', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', '{}', '2026-12-09T13:55:29.579Z'),
('f25b25a4-3815-48fc-aee0-19e45e1cb72b', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'auth.logout', 'user', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', '{}', '2026-12-10T08:17:24.536Z'),
('f278a01e-67f2-4cd9-8d9c-68607b567413', '62144184-dca7-4d60-a522-f185e59c2108', 'auth.login', 'user', '62144184-dca7-4d60-a522-f185e59c2108', '{}', '2026-12-08T12:38:10.168Z'),
('f387fd09-584c-4951-a2cb-b56a357fcf00', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'user.deactivated', 'user', '62144184-dca7-4d60-a522-f185e59c2108', '{}', '2026-12-08T09:09:33.183Z'),
('f51208ab-cdc0-49a0-b22f-4b4598844365', NULL, 'auth.login_failed', NULL, NULL, '{}', '2026-11-14T14:21:31.171Z'),
('f750ded2-6f04-4494-b5cc-23a0478123a4', NULL, 'auth.login_failed', NULL, NULL, '{}', '2026-12-08T12:20:04.059Z'),
('f9eb56db-0d05-47dc-99af-8b6a706cadb5', '0dedd43b-e865-40a8-934b-ccd1b0d8fa62', 'appointment.created', 'appointment', 'a9d4b2ee-e111-4edc-8fa3-9f6f23cffc12', '{}', '2026-12-07T09:43:08.165Z'),
('fa282e24-ce80-4ae7-99c1-61a19e03de42', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'appointment.list_accessed', 'appointment', NULL, '{}', '2026-12-07T09:47:34.099Z'),
('faabe829-5326-49d5-aa51-8e3e8549a45e', '62144184-dca7-4d60-a522-f185e59c2108', 'auth.logout', 'user', '62144184-dca7-4d60-a522-f185e59c2108', '{}', '2026-12-08T12:39:24.413Z'),
('fcc88c06-b0ae-40d2-ae1f-c734bea6135a', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-06T12:35:34.363Z'),
('fda6cfe8-46d0-40b7-b9a2-5dbe17bf3d16', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'user.activated', 'user', '6478d1e6-0e00-450c-b68d-bb10b0c587b2', '{}', '2026-12-09T13:54:05.404Z'),
('fde8a1c2-12bb-4508-8d26-6bd510716d56', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'appointment.list_accessed', 'appointment', NULL, '{}', '2026-12-06T12:34:17.759Z'),
('fdf25cd8-2a3f-4ba0-ae73-7148f95ed278', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'user.staff_created', 'user', '736f00c1-6f22-487d-8f21-d93bf8204374', '{\"role\":\"receptionist\"}', '2026-12-08T12:30:18.811Z'),
('fea78300-061c-4575-8dde-e488a8e8bf37', '0dedd43b-e865-40a8-934b-ccd1b0d8fa62', 'clinical.patient_records_accessed', 'patient', '108a4420-c059-40e1-90a5-43b9e1d8ab6f', '{}', '2026-12-07T09:43:13.089Z'),
('fead9608-528e-4704-b2b4-04a335b679c1', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'appointment.list_accessed', 'appointment', NULL, '{}', '2026-12-07T09:47:34.312Z'),
('feb397ac-b23c-4798-b3ae-d4b85750f072', '62144184-dca7-4d60-a522-f185e59c2108', 'auth.logout', 'user', '62144184-dca7-4d60-a522-f185e59c2108', '{}', '2026-12-10T08:20:46.946Z'),
('ff3f4b00-8875-4830-bf46-bd707f9abf05', 'aae9d27d-6c34-4416-bb3f-4160d2edf262', 'patient.list_accessed', 'patient', NULL, '{}', '2026-12-06T12:34:40.367Z');

-- --------------------------------------------------------

--
-- Table structure for table `clinical_notes`
--

CREATE TABLE `clinical_notes` (
  `id` varchar(36) NOT NULL,
  `visit_id` varchar(36) NOT NULL,
  `doctor_id` varchar(36) NOT NULL,
  `diagnosis` text NOT NULL,
  `body` mediumtext NOT NULL,
  `created_at` varchar(35) NOT NULL,
  `updated_at` varchar(35) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `clinic_settings`
--

CREATE TABLE `clinic_settings` (
  `setting_key` varchar(64) NOT NULL,
  `setting_value` text NOT NULL,
  `updated_at` varchar(35) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `clinic_settings`
--

INSERT INTO `clinic_settings` (`setting_key`, `setting_value`, `updated_at`) VALUES
('appointment_window_days', '30', '2026-11-14T13:45:10.967Z'),
('cancellation_cutoff_hours', '2', '2026-11-14T13:45:10.967Z'),
('clinic_name', 'AMRAN Hospital Specialist Clinic', '2026-11-14T13:45:10.967Z'),
('emergency_phone', '991', '2026-11-14T13:45:10.967Z');

-- --------------------------------------------------------

--
-- Table structure for table `departments`
--

CREATE TABLE `departments` (
  `id` varchar(36) NOT NULL,
  `name` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` varchar(35) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `departments`
--

INSERT INTO `departments` (`id`, `name`, `description`, `active`, `created_at`) VALUES
('0a16bd4b-d661-4cb6-990e-2c0603c022d9', 'Cardiology', 'Cardiac evaluations, ECG, heart health diagnostics and treatment.', 1, '2026-11-14T13:45:36.767Z'),
('5c57e94c-5d8b-4529-88c2-4a75aaca66c1', 'Orthopedics', 'Musculoskeletal injuries, joints, and spine care.', 1, '2026-11-14T13:45:36.782Z'),
('be4aeff0-a147-4c9b-bc04-4eb0064f5ff7', 'Pediatrics', 'Comprehensive infant, child, and adolescent healthcare.', 1, '2026-11-14T13:45:36.772Z'),
('d8ab459c-6d19-4232-b23a-f8dc3d59492b', 'General Medicine', 'Primary healthcare, routine consultations, and preventative medicine.', 1, '2026-11-14T13:45:36.751Z');

-- --------------------------------------------------------

--
-- Table structure for table `doctor_schedules`
--

CREATE TABLE `doctor_schedules` (
  `id` varchar(36) NOT NULL,
  `doctor_id` varchar(36) NOT NULL,
  `weekday` tinyint(4) NOT NULL COMMENT '0=Sun, 6=Sat',
  `start_time` varchar(10) NOT NULL COMMENT 'HH:MM',
  `end_time` varchar(10) NOT NULL COMMENT 'HH:MM',
  `effective_from` varchar(15) DEFAULT NULL,
  `effective_to` varchar(15) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `doctor_schedules`
--

INSERT INTO `doctor_schedules` (`id`, `doctor_id`, `weekday`, `start_time`, `end_time`, `effective_from`, `effective_to`) VALUES
('11a47f4e-5b64-4a58-9112-17ffdb2fbc50', '9f1de3b3-9377-46a1-af87-a7f28a3d97e5', 5, '08:00', '20:00', NULL, NULL),
('1ad2be67-348d-43f1-b7fa-a838eff8ad9e', '9f1de3b3-9377-46a1-af87-a7f28a3d97e5', 3, '08:00', '20:00', NULL, NULL),
('23f1a94f-640a-44da-8d16-a0c1815bcaf3', '9f1de3b3-9377-46a1-af87-a7f28a3d97e5', 2, '08:00', '20:00', NULL, NULL),
('47c01abd-b00e-4022-9fe3-b0c2b6627134', '7a9c6567-60d0-47c4-9b27-e454a55ba7c1', 1, '08:00', '20:00', NULL, NULL),
('4e435301-42b4-4b79-b857-577d2af99fd8', '7a9c6567-60d0-47c4-9b27-e454a55ba7c1', 2, '08:00', '20:00', NULL, NULL),
('515c0b3a-26d7-4716-880e-0aa2fbc64b2e', '9f1de3b3-9377-46a1-af87-a7f28a3d97e5', 6, '08:00', '20:00', NULL, NULL),
('56de761c-1480-4727-8ba8-f812c0f8aad7', '7a9c6567-60d0-47c4-9b27-e454a55ba7c1', 0, '08:00', '20:00', NULL, NULL),
('79dcfaf1-0953-4594-be6c-891b70877d87', '8fd2e3e0-18b8-4a16-a019-69d128fd2714', 6, '08:00', '20:00', NULL, NULL),
('80ff4577-c81d-444b-8a6f-6cb1e60e208b', '7a9c6567-60d0-47c4-9b27-e454a55ba7c1', 3, '08:00', '20:00', NULL, NULL),
('868c5822-b0a6-45bb-855f-24ebd9cc560b', '7a9c6567-60d0-47c4-9b27-e454a55ba7c1', 6, '08:00', '20:00', NULL, NULL),
('92f7afce-3621-4706-a634-b0ff63ded6c9', '8fd2e3e0-18b8-4a16-a019-69d128fd2714', 5, '08:00', '20:00', NULL, NULL),
('ae83237f-7def-4405-a016-ef2876984826', '7a9c6567-60d0-47c4-9b27-e454a55ba7c1', 4, '08:00', '20:00', NULL, NULL),
('af69a277-6508-49f5-9da9-a1dc1fe2d02b', '8fd2e3e0-18b8-4a16-a019-69d128fd2714', 2, '08:00', '20:00', NULL, NULL),
('cc365cb3-9921-481d-bdea-8dba4c948971', '6478d1e6-0e00-450c-b68d-bb10b0c587b2', 4, '09:00', '17:00', NULL, NULL),
('dbb7b0be-21c6-4727-ad67-fcb214578c0c', '9f1de3b3-9377-46a1-af87-a7f28a3d97e5', 4, '08:00', '20:00', NULL, NULL),
('dbea75fc-b3a5-47c8-b906-b7ae9dd55958', '8fd2e3e0-18b8-4a16-a019-69d128fd2714', 3, '08:00', '20:00', NULL, NULL),
('dfe938cb-189d-4830-9db7-2f9492f555a8', '8fd2e3e0-18b8-4a16-a019-69d128fd2714', 0, '08:00', '20:00', NULL, NULL),
('e172395a-1a1c-4256-a6c6-d7dc60787440', '8fd2e3e0-18b8-4a16-a019-69d128fd2714', 4, '08:00', '20:00', NULL, NULL),
('e5fa6ae9-9b30-415d-9245-5070756fa53f', '7a9c6567-60d0-47c4-9b27-e454a55ba7c1', 5, '08:00', '20:00', NULL, NULL),
('e6d00ea8-17c2-452b-9ed4-e15416aa5166', '9f1de3b3-9377-46a1-af87-a7f28a3d97e5', 1, '08:00', '20:00', NULL, NULL),
('f59a9bec-1799-4545-a604-daf0c03f95cc', '8fd2e3e0-18b8-4a16-a019-69d128fd2714', 1, '08:00', '20:00', NULL, NULL),
('f5d4600b-a33e-4921-827a-f5a6198b290f', '9f1de3b3-9377-46a1-af87-a7f28a3d97e5', 0, '08:00', '20:00', NULL, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `password_resets`
--

CREATE TABLE `password_resets` (
  `token_hash` varchar(64) NOT NULL,
  `user_id` varchar(36) NOT NULL,
  `expires_at` varchar(35) NOT NULL,
  `used_at` varchar(35) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `password_resets`
--

INSERT INTO `password_resets` (`token_hash`, `user_id`, `expires_at`, `used_at`) VALUES
('338e65e0237fc0a24f675612ab93b13be2643b13b7e88a435d47f27079c57621', '62144184-dca7-4d60-a522-f185e59c2108', '2026-12-10T08:48:27.072Z', '2026-12-10T08:18:42.043Z');

-- --------------------------------------------------------

--
-- Table structure for table `patients`
--

CREATE TABLE `patients` (
  `id` varchar(36) NOT NULL,
  `user_id` varchar(36) NOT NULL,
  `phone` varchar(50) DEFAULT NULL,
  `age` int(11) DEFAULT NULL,
  `date_of_birth` varchar(15) DEFAULT NULL,
  `address` varchar(500) DEFAULT NULL,
  `emergency_contact` varchar(500) DEFAULT NULL,
  `created_at` varchar(35) NOT NULL,
  `updated_at` varchar(35) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `patients`
--

INSERT INTO `patients` (`id`, `user_id`, `phone`, `age`, `date_of_birth`, `address`, `emergency_contact`, `created_at`, `updated_at`) VALUES
('108a4420-c059-40e1-90a5-43b9e1d8ab6f', '0dedd43b-e865-40a8-934b-ccd1b0d8fa62', '+251984681802', NULL, NULL, NULL, NULL, '2026-11-14T15:52:57.058Z', '2026-11-14T15:52:57.058Z'),
('3fdca423-9843-4980-a229-27b45ed481bb', '62144184-dca7-4d60-a522-f185e59c2108', '+251953868816', NULL, NULL, NULL, NULL, '2026-12-04T11:48:14.745Z', '2026-12-08T12:22:19.995Z'),
('78c58126-19ce-4488-ab83-2259fa8670f8', '1a1af2a1-a499-4596-abf0-c88403de0116', '0900454647', 21, '2005-02-06', 'Harar', NULL, '2026-12-06T12:38:47.228Z', '2026-12-06T12:38:47.228Z');

-- --------------------------------------------------------

--
-- Table structure for table `prescriptions`
--

CREATE TABLE `prescriptions` (
  `id` varchar(36) NOT NULL,
  `visit_id` varchar(36) NOT NULL,
  `doctor_id` varchar(36) NOT NULL,
  `medication` text NOT NULL,
  `instructions` text NOT NULL,
  `created_at` varchar(35) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `services`
--

CREATE TABLE `services` (
  `id` varchar(36) NOT NULL,
  `department_id` varchar(36) NOT NULL,
  `name` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `duration_minutes` int(11) NOT NULL,
  `active` tinyint(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `services`
--

INSERT INTO `services` (`id`, `department_id`, `name`, `description`, `duration_minutes`, `active`) VALUES
('798bd33e-0451-49e7-8bc0-1a1924516af1', 'd8ab459c-6d19-4232-b23a-f8dc3d59492b', 'General Consultation', 'Standard general practitioner checkup.', 30, 1),
('9531b8f2-4c87-4e1d-8aed-08a6a53f7bd7', '0a16bd4b-d661-4cb6-990e-2c0603c022d9', 'Cardiology Consultation', 'Specialist consultation for cardiovascular symptoms.', 45, 1),
('9aa09fba-4b8f-4c42-ac8f-62d531ac35e7', 'd8ab459c-6d19-4232-b23a-f8dc3d59492b', 'Comprehensive Health Exam', 'Detailed full-body physical examination.', 60, 1);

-- --------------------------------------------------------

--
-- Table structure for table `sessions`
--

CREATE TABLE `sessions` (
  `token_hash` varchar(64) NOT NULL,
  `user_id` varchar(36) NOT NULL,
  `expires_at` varchar(35) NOT NULL,
  `created_at` varchar(35) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` varchar(36) NOT NULL,
  `email` varchar(255) NOT NULL,
  `full_name` varchar(255) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role` enum('admin','receptionist','doctor','patient') NOT NULL,
  `active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` varchar(35) NOT NULL,
  `updated_at` varchar(35) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `email`, `full_name`, `password_hash`, `role`, `active`, `created_at`, `updated_at`) VALUES
('0dedd43b-e865-40a8-934b-ccd1b0d8fa62', 'banchgeteneh33@gmail.com', 'Mahlet Tadele Mulatu', 'scrypt$16384$8$1$ifJCewuHixQvI0L7aQpUsw$cqSPfwxfnVYJh0wlZQw7YNjzusnMEXYKhu0LL0HkfYgfvQsh36-qpCSHfl7BvfUUrJOn5UFuICNJRE5Ihiqdrw', 'patient', 1, '2026-11-14T15:52:57.058Z', '2026-12-08T12:36:57.205Z'),
('1a1af2a1-a499-4596-abf0-c88403de0116', 'meri@gmail.com', 'Meron Tesfaye Neway', 'scrypt$16384$8$1$E1k3XeoY-EAxvOag_Q2Fcw$o7RyRjLIcMJakb7tnkzWq3T9DgCLNgTQ_LmTFR-DrqK3J5a6tKCJ8ziakMLHwZqUHVN5WNBf4cSYFMRm1uPa7A', 'patient', 1, '2026-12-06T12:38:47.228Z', '2026-12-09T13:50:21.113Z'),
('62144184-dca7-4d60-a522-f185e59c2108', 'ma@gmail.com', 'Mahlet Tadele Mulatu', 'scrypt$16384$8$1$jZjfD4bYt4bkKf04ZBMwdQ$IkGBCaPTPgJiV5c9b92weJk0k6EZ0D7FS0kcutuXuepcUatzACUMnlWXkhmK9QwvT-lMtf5UFRyU7TnjjH-nCg', 'patient', 1, '2026-12-04T11:48:14.745Z', '2026-12-10T08:18:42.055Z'),
('6478d1e6-0e00-450c-b68d-bb10b0c587b2', 'm26@gmail.com', 'Dr Mahlet', 'scrypt$16384$8$1$K0sokMPPNd7Ag-nVmzNT4w$uvZFxHyjhq7maOlOr6cOfMKcVG77cimMTz6YQxZ42sxPfp1kXcxXtB-GOIR4JyrWMHXe5j1oyAHEkUinR51Xkw', 'doctor', 1, '2026-12-08T12:32:23.014Z', '2026-12-09T13:55:05.341Z'),
('736f00c1-6f22-487d-8f21-d93bf8204374', 'h@gmail.com', 'hermela', 'scrypt$16384$8$1$Nps7z0sP6Vqavmr7gkyl6w$RkZSvEn5NetBBPOs9OPW39VG9H88SzO5ExHBoN0JxkX3PqglOa_xASIFAU0JS2w_ZXPxkX9HBx6g7oE_vU4ceQ', 'receptionist', 1, '2026-12-08T12:30:18.806Z', '2026-12-08T12:30:18.806Z'),
('7a9c6567-60d0-47c4-9b27-e454a55ba7c1', 'dr.dawit@amran.com', 'Dr. Dawit Solomon (Pediatrics)', 'scrypt$16384$8$1$E9urYdMqH4SDXXVb6yNR_g$MiPEkRicqL73vIuGHuxteDGegkKz5Db9dulyr6lBibYgsytKHk7FaL2sj7H8CunWR1QPVGIohCYCzkDpM8PrkQ', 'doctor', 1, '2026-12-06T12:49:42.431Z', '2026-12-06T12:49:42.431Z'),
('8fd2e3e0-18b8-4a16-a019-69d128fd2714', 'dr.hanna@amran.com', 'Dr. Hanna Tesfaye (Cardiology)', 'scrypt$16384$8$1$wpAw5N8HHETqFPU2jqpN0Q$eROjU8o6bYL0XK05GGR62M82Nt8PNeZdVLZKdoAXZQPElvgMAxYPg6ahjeCGZrkuXy9a2GlKOJNWvUfVuQoQFA', 'doctor', 1, '2026-12-06T12:49:42.431Z', '2026-12-06T12:49:42.431Z'),
('9f1de3b3-9377-46a1-af87-a7f28a3d97e5', 'dr.abebe@amran.com', 'Dr. Abebe Bekele (General Medicine)', 'scrypt$16384$8$1$SQjth5Bi639BDpkxSU3Y_Q$aVYEHxapZLPf5WKtr_7PsSPnYYpII7afB-nwa5qVATo6mTTcTh27TSwm14PxEEpHH6dGYBzAMBtAA_nyCt-VYw', 'doctor', 1, '2026-12-06T12:49:42.431Z', '2026-12-06T12:49:42.431Z'),
('aae9d27d-6c34-4416-bb3f-4160d2edf262', 'mah@gmail.com', 'mah', 'scrypt$16384$8$1$CStO5sDMR-WUFwk7PN4f6w$eYrLmkqx3R-qxeWOJ4fuyP2CG5RX_161svqmyF_gfhjH3G1Fm0K2epNEmZZcgeiXmhhkYOqgXCibA2YY4-cmsw', 'admin', 1, '2026-12-04T11:47:09.240Z', '2026-12-08T08:24:09.989Z');

-- --------------------------------------------------------

--
-- Table structure for table `visits`
--

CREATE TABLE `visits` (
  `id` varchar(36) NOT NULL,
  `appointment_id` varchar(36) NOT NULL,
  `doctor_id` varchar(36) NOT NULL,
  `summary` text DEFAULT NULL,
  `created_at` varchar(35) NOT NULL,
  `updated_at` varchar(35) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Indexes for dumped tables
--

--
-- Indexes for table `appointments`
--
ALTER TABLE `appointments`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_appointments_doctor_time` (`doctor_id`,`starts_at`,`ends_at`),
  ADD KEY `idx_appointments_patient_time` (`patient_id`,`starts_at`),
  ADD KEY `idx_appointments_status_time` (`status`,`starts_at`),
  ADD KEY `fk_appointments_service` (`service_id`),
  ADD KEY `fk_appointments_created_by` (`created_by`);

--
-- Indexes for table `audit_events`
--
ALTER TABLE `audit_events`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_audit_events_created` (`created_at`),
  ADD KEY `idx_audit_events_actor` (`actor_id`,`created_at`);

--
-- Indexes for table `clinical_notes`
--
ALTER TABLE `clinical_notes`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_notes_visit` (`visit_id`),
  ADD KEY `fk_notes_doctor` (`doctor_id`);

--
-- Indexes for table `clinic_settings`
--
ALTER TABLE `clinic_settings`
  ADD PRIMARY KEY (`setting_key`);

--
-- Indexes for table `departments`
--
ALTER TABLE `departments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_departments_name` (`name`);

--
-- Indexes for table `doctor_schedules`
--
ALTER TABLE `doctor_schedules`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_schedules_doctor` (`doctor_id`);

--
-- Indexes for table `password_resets`
--
ALTER TABLE `password_resets`
  ADD PRIMARY KEY (`token_hash`),
  ADD KEY `fk_resets_user` (`user_id`);

--
-- Indexes for table `patients`
--
ALTER TABLE `patients`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_patients_user_id` (`user_id`);

--
-- Indexes for table `prescriptions`
--
ALTER TABLE `prescriptions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_prescriptions_visit` (`visit_id`),
  ADD KEY `fk_prescriptions_doctor` (`doctor_id`);

--
-- Indexes for table `services`
--
ALTER TABLE `services`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_services_dept_name` (`department_id`,`name`);

--
-- Indexes for table `sessions`
--
ALTER TABLE `sessions`
  ADD PRIMARY KEY (`token_hash`),
  ADD KEY `idx_sessions_expiry` (`expires_at`),
  ADD KEY `fk_sessions_user` (`user_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_users_email` (`email`);

--
-- Indexes for table `visits`
--
ALTER TABLE `visits`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_visits_appointment_id` (`appointment_id`),
  ADD KEY `fk_visits_doctor` (`doctor_id`);

--
-- Constraints for dumped tables
--

--
-- Constraints for table `appointments`
--
ALTER TABLE `appointments`
  ADD CONSTRAINT `fk_appointments_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_appointments_doctor` FOREIGN KEY (`doctor_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_appointments_patient` FOREIGN KEY (`patient_id`) REFERENCES `patients` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_appointments_service` FOREIGN KEY (`service_id`) REFERENCES `services` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `audit_events`
--
ALTER TABLE `audit_events`
  ADD CONSTRAINT `fk_audit_actor` FOREIGN KEY (`actor_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `clinical_notes`
--
ALTER TABLE `clinical_notes`
  ADD CONSTRAINT `fk_notes_doctor` FOREIGN KEY (`doctor_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_notes_visit` FOREIGN KEY (`visit_id`) REFERENCES `visits` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `doctor_schedules`
--
ALTER TABLE `doctor_schedules`
  ADD CONSTRAINT `fk_schedules_doctor` FOREIGN KEY (`doctor_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `password_resets`
--
ALTER TABLE `password_resets`
  ADD CONSTRAINT `fk_resets_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `patients`
--
ALTER TABLE `patients`
  ADD CONSTRAINT `fk_patients_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `prescriptions`
--
ALTER TABLE `prescriptions`
  ADD CONSTRAINT `fk_prescriptions_doctor` FOREIGN KEY (`doctor_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_prescriptions_visit` FOREIGN KEY (`visit_id`) REFERENCES `visits` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `services`
--
ALTER TABLE `services`
  ADD CONSTRAINT `fk_services_dept` FOREIGN KEY (`department_id`) REFERENCES `departments` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `sessions`
--
ALTER TABLE `sessions`
  ADD CONSTRAINT `fk_sessions_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `visits`
--
ALTER TABLE `visits`
  ADD CONSTRAINT `fk_visits_appointment` FOREIGN KEY (`appointment_id`) REFERENCES `appointments` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_visits_doctor` FOREIGN KEY (`doctor_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
