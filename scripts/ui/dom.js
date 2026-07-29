import { $ } from "../utils/dom.js";

export function confirmDialog(message) {
	const dlg = $("confirm-dialog");
	$("confirm-text").textContent = message;
	dlg.showModal();
	$("confirm-ok").focus(); // Enter confirms, Esc cancels
	return new Promise(resolve => {
		const done = val => {
			dlg.close();
			cleanup();
			resolve(val);
		};
		const onOk = () => done(true);
		const onCancel = () => done(false);
		const onDismiss = () => {
			cleanup();
			resolve(false);
		};
		function cleanup() {
			$("confirm-ok").removeEventListener("click", onOk);
			$("confirm-cancel").removeEventListener("click", onCancel);
			dlg.removeEventListener("cancel", onDismiss);
		}
		$("confirm-ok").addEventListener("click", onOk);
		$("confirm-cancel").addEventListener("click", onCancel);
		dlg.addEventListener("cancel", onDismiss);
	});
}
