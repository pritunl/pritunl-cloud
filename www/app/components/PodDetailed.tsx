/// <reference path="../References.d.ts"/>
import * as React from 'react';
import * as Constants from '../Constants';
import * as Styles from '../Styles';
import * as PodTypes from '../types/PodTypes';
import * as PodActions from '../actions/PodActions';
import * as OrganizationTypes from "../types/OrganizationTypes";
import CompletionStore from '../stores/CompletionStore';
import PodsStore from '../stores/PodsStore';
import PageInput from './PageInput';
import PageSelect from './PageSelect';
import PageSwitch from './PageSwitch';
import PageInfo from './PageInfo';
import Relations from './Relations';
import PodWorkspace from './PodWorkspace';
import PodSave from './PodSave';
import PageSave from './PageSave';
import ConfirmButton from './ConfirmButton';
import Help from './Help';
import PageTextArea from "./PageTextArea";

interface Props {
	organizations: OrganizationTypes.OrganizationsRo;
	pod: PodTypes.PodRo;
	unitId?: string;
	onUnitSelect?: (unitId: string) => void;
	mode: string;
	onMode: (mode: string) => void;
	settings: boolean;
	toggleSettings: () => void;
	sidebar: boolean;
	toggleSidebar: () => void;
}

interface State {
	disabled: boolean;
	changed: boolean;
	unitChanged: boolean;
	saveDialog: boolean;
	discardDialog: boolean;
	message: string;
	pod: PodTypes.Pod;
}

const css = {
	card: {
		width: '100%',
		height: '100%',
		position: 'relative',
		padding: '48px 10px 0 10px',
	} as React.CSSProperties,
	button: {
		height: '30px',
	} as React.CSSProperties,
	buttons: {
		position: 'absolute',
		top: 0,
		left: 0,
		right: 0,
		padding: '5px 4px 4px 4px',
		height: '39px',
	} as React.CSSProperties,
	item: {
		margin: '9px 5px 0 5px',
		minHeight: '20px',
	} as React.CSSProperties,
	itemsLabel: {
		display: 'block',
	} as React.CSSProperties,
	itemsAdd: {
		margin: '8px 0 15px 0',
	} as React.CSSProperties,
	group: {
		flex: 1,
		minWidth: '280px',
		margin: '0 10px',
	} as React.CSSProperties,
	title: {
		cursor: 'pointer',
		margin: '3px',
	} as React.CSSProperties,
	save: {
		marginBottom: '10px',
	} as React.CSSProperties,
	restore: {
		marginLeft: '10px',
	} as React.CSSProperties,
	label: {
		width: '100%',
		maxWidth: '280px',
	} as React.CSSProperties,
	status: {
		margin: '6px 0 0 1px',
	} as React.CSSProperties,
	icon: {
		marginRight: '3px',
	} as React.CSSProperties,
	inputGroup: {
		width: '100%',
	} as React.CSSProperties,
	protocol: {
		flex: '0 1 auto',
	} as React.CSSProperties,
	port: {
		flex: '1',
	} as React.CSSProperties,
	select: {
		margin: '7px 0px 0px 6px',
		paddingTop: '3px',
	} as React.CSSProperties,
	role: {
		margin: '9px 5px 0 5px',
		minHeight: '20px',
	} as React.CSSProperties,
	rules: {
		marginBottom: '15px',
	} as React.CSSProperties,
};

export default class PodDetailed extends React.Component<Props, State> {
	draftsSyncTimeout: NodeJS.Timeout

	constructor(props: any, context: any) {
		super(props, context);
		this.state = {
			disabled: false,
			changed: false,
			unitChanged: false,
			saveDialog: false,
			discardDialog: false,
			message: '',
			pod: null,
		};
	}

	set(name: string, val: any): void {
		let pod: any;

		if (this.state.changed) {
			pod = {
				...this.state.pod,
			};
		} else {
			pod = {
				...this.props.pod,
			};
		}

		pod[name] = val;

		this.setState({
			...this.state,
			changed: true,
			pod: pod,
		});
	}

	getUnitChanges(): PodTypes.UnitChange[] {
		let units: PodTypes.Unit[]
		if (this.state.pod) {
			units = this.state.pod.units
		} else if (this.props.pod.drafts?.length) {
			units = this.props.pod.drafts
		} else {
			units = this.props.pod.units
		}

		let origUnits = this.props.pod.units || []
		let changes: PodTypes.UnitChange[] = []
		for (let unit of (units || [])) {
			let origUnit = origUnits.find(
				origUnit => origUnit.id === unit.id)

			if (unit.delete) {
				if (origUnit) {
					changes.push({
						id: unit.id,
						name: origUnit.name,
						kind: origUnit.kind,
						delete: true,
						original: origUnit.spec || "",
						modified: "",
					})
				}
			} else if (!origUnit) {
				changes.push({
					id: unit.id,
					name: unit.name,
					kind: unit.kind,
					new: true,
					original: "",
					modified: unit.spec || "",
				})
			} else if ((unit.spec || "") !== (origUnit.spec || "")) {
				changes.push({
					id: unit.id,
					name: unit.name,
					kind: origUnit.kind,
					original: origUnit.spec || "",
					modified: unit.spec || "",
				})
			}
		}

		return changes
	}

	onSaveDialog = (): void => {
		if (!this.getUnitChanges().length) {
			this.onSave()
			return
		}

		this.setState({
			...this.state,
			saveDialog: true,
		});
	}

	onSaveConfirm = (): void => {
		if (!this.state.saveDialog) {
			return
		}

		this.onSave()
	}

	onDiscardDialog = (): void => {
		this.setState({
			...this.state,
			discardDialog: true,
		});
	}

	onDiscardConfirm = (): void => {
		if (!this.state.discardDialog) {
			return
		}

		this.onDiscard()
	}

	onDiscard = (): void => {
		if (this.draftsSyncTimeout) {
			clearTimeout(this.draftsSyncTimeout)
			this.draftsSyncTimeout = null
		}

		PodsStore.setDrafts(this.props.pod.id, [])
		PodActions.commitDrafts({
			...this.props.pod,
			drafts: [],
		}, true)

		this.setState({
			...this.state,
			changed: false,
			unitChanged: false,
			discardDialog: false,
			pod: null,
		});
		this.props.onMode("view")
	}

	onSave = (): void => {
		this.setState({
			...this.state,
			disabled: true,
			saveDialog: false,
		});

		let pod = this.state.pod
		if (!pod && this.props.pod.drafts?.length) {
			pod = {
				...this.props.pod,
				units: this.props.pod.drafts,
			}
		}

		for (let unit of pod.units) {
			unit.deploy_spec = ""
		}

		let drafts: PodTypes.Unit[]
		if (this.draftsSyncTimeout) {
			clearTimeout(this.draftsSyncTimeout)
			this.draftsSyncTimeout = null
			drafts = pod.units
		}

		PodActions.commit(pod).then((): void => {
			this.setState({
				...this.state,
				message: 'Your changes have been saved',
				changed: false,
				unitChanged: false,
				disabled: false,
			});

			let synced = (): void => {
				PodsStore.addChangeListen((): void => {
					if (!this.state.changed) {
						this.setState({
							...this.state,
							pod: null,
							changed: false,
							unitChanged: false,
						});
						this.props.onMode(this.props.mode === "edit" ?
							"view" : this.props.mode);
					}
				});
			}
			PodActions.sync(true).then(synced, synced)

			setTimeout((): void => {
				this.setState({
					...this.state,
					message: '',
				});
			}, 3000);
		}).catch((): void => {
			if (drafts && this.state.pod?.units === drafts) {
				PodActions.commitDrafts({
					...this.props.pod,
					drafts: drafts,
				})
			}

			this.setState({
				...this.state,
				message: '',
				disabled: false,
			});
		});
	}

	onChangeCommit = (unitId: string, commit: string): void => {
		let pod: PodTypes.Pod

		if (this.state.changed) {
			pod = {
				...this.state.pod,
			};
			pod.units = [...(pod.units || [])]

			for (let i = 0; i < pod.units.length; i++) {
				if (pod.units[i].id === unitId) {
					pod.units[i].deploy_spec = commit
					break
				}
			}

			this.setState({
				...this.state,
				disabled: true,
				changed: true,
				unitChanged: true,
				pod: pod,
			})
		} else {
			pod = this.props.pod

			this.setState({
				...this.state,
				disabled: true,
			})
		}

		let deployPod: PodTypes.Pod = {
			...this.props.pod,
			units: [],
		}

		for (let i = 0; i < pod.units.length; i++) {
			if (pod.units[i].id === unitId) {
				deployPod.units = [{
					...pod.units[i],
					deploy_spec: commit,
				}]
				break
			}
		}

		PodActions.commitDeploy(deployPod).then((): void => {
			this.setState({
				...this.state,
				disabled: false,
			})
		}).catch((): void => {
			this.setState({
				...this.state,
				disabled: false,
			})
		})
	}

	onEdit = (units: PodTypes.Unit[]): void => {
		let pod: any;

		if (this.state.changed) {
			pod = {
				...this.state.pod,
			};
		} else {
			pod = {
				...this.props.pod,
			};
		}

		pod.units = units

		let newMode = "view"
		for (let unit of units) {
			if (!unit.delete) {
				newMode = "edit"
			}
		}

		this.setState({
			...this.state,
			changed: true,
			unitChanged: true,
			pod: pod,
		});
		this.props.onMode(newMode)

		if (this.draftsSyncTimeout) {
			clearTimeout(this.draftsSyncTimeout)
		}

		PodsStore.setDrafts(pod.id, units)
		this.draftsSyncTimeout = setTimeout(() => {
			if (pod.id != this.props.pod?.id) {
				return
			}

			PodActions.commitDrafts({
				...this.props.pod,
				drafts: units,
			})
			this.draftsSyncTimeout = null
		}, 500)
	}

	onRestoreUnits = (): void => {
		let units: PodTypes.Unit[]
		if (this.state.pod) {
			units = this.state.pod.units
		} else if (this.props.pod.drafts?.length) {
			units = this.props.pod.drafts
		} else {
			units = this.props.pod.units
		}

		let origUnits = this.props.pod.units || []
		let restored: PodTypes.Unit[] = []
		for (let unit of (units || [])) {
			if (!unit.delete) {
				restored.push(unit)
				continue
			}

			let origUnit = origUnits.find(
				origUnit => origUnit.id === unit.id)
			if (origUnit) {
				restored.push({
					...origUnit,
				})
			}
		}

		this.onEdit(restored)
	}

	onDelete = (): void => {
		this.setState({
			...this.state,
			disabled: true,
		});
		PodActions.remove(this.props.pod.id).then((): void => {
			this.setState({
				...this.state,
				disabled: false,
			});
		}).catch((): void => {
			this.setState({
				...this.state,
				disabled: false,
			});
		});
	}

	render(): JSX.Element {
		let pod: PodTypes.Pod
		let podOrig = this.props.pod
		let hasDrafts = !!this.props.pod.drafts?.length

		if (this.state.pod) {
			pod = this.state.pod
		} else if (hasDrafts) {
			pod = {
				...this.props.pod,
				units: this.props.pod.drafts,
			}
		} else {
			pod = this.props.pod
		}

		let hasOrganizations = !!this.props.organizations.length;
		let organizationsSelect: JSX.Element[] = [];
		if (this.props.organizations && this.props.organizations.length) {
			organizationsSelect.push(
				<option key="null" value="">Select Organization</option>);

			for (let organization of this.props.organizations) {
				organizationsSelect.push(
					<option
						key={organization.id}
						value={organization.id}
					>{organization.name}</option>,
				);
			}
		}

		if (!hasOrganizations) {
			organizationsSelect.push(
				<option key="null" value="">No Organizations</option>);
		}

		let orgName = '';
		if (pod.organization) {
			let org = CompletionStore.organization(pod.organization);
			orgName = org ? org.name : pod.organization;
		}

		let hasDeleted = false
		for (let unit of (pod.units || [])) {
			if (unit.delete && (podOrig.units || []).find(
					origUnit => origUnit.id === unit.id)) {
				hasDeleted = true
				break
			}
		}

		let unitChanges = this.getUnitChanges()
		let hasUnitChanges = !!unitChanges.length

		return <div
			style={css.card}
			className="bp5-card layout vertical flex"
		>
			<div className="layout horizontal wrap">
				<div style={css.group}>
					<div
						className="layout horizontal bp5-card-header"
						style={css.buttons}
					>
						<button
							className={"bp5-button bp5-minimal " + (
								this.props.sidebar ? "bp5-icon-drawer-right" :
								"bp5-icon-drawer-left")}
							type="button"
							onClick={this.props.toggleSidebar}
						/>
						<div
							className="bp5-tag bp5-intent-primary no-select"
							style={css.title}
							onClick={this.props.toggleSettings}
						>
							<b>Name:</b>&nbsp;{pod.name}
						</div>
						<div
							hidden={!orgName}
							className="bp5-tag no-select"
							style={css.title}
							onClick={this.props.toggleSettings}
						>
							<b>Organization:</b>&nbsp;{orgName}
						</div>
						<div className="flex"/>
						<Relations kind="pod" id={this.props.pod.id}/>
						<button
							className={"bp5-button bp5-minimal bp5-icon-cog" + (
								this.props.settings ? " bp5-intent-danger" : " bp5-intent-primary")}
							type="button"
							onClick={this.props.toggleSettings}
						>{this.props.settings ? "Close" : ""} Pod Settings</button>
						<ConfirmButton
							className="bp5-minimal bp5-intent-danger bp5-icon-trash"
							style={css.button}
							safe={true}
							progressClassName="bp5-intent-danger"
							dialogClassName="bp5-intent-danger bp5-icon-delete"
							dialogLabel="Delete Pod"
							confirmMsg="Permanently delete this pod"
							confirmInput={true}
							items={[pod.name]}
							disabled={this.state.disabled}
							onConfirm={this.onDelete}
						/>
					</div>
					<PageInput
						hidden={!this.props.settings}
						label="Name"
						help="Name of pod"
						type="text"
						placeholder="Enter name"
						value={pod.name}
						onChange={(val): void => {
							this.set('name', val);
						}}
					/>
					<PageSelect
						disabled={this.state.disabled || !hasOrganizations}
						hidden={!this.props.settings || Constants.user}
						label="Organization"
						help="Organization for pod."
						value={pod.organization}
						onChange={(val): void => {
							this.set('organization', val);
						}}
					>
						{organizationsSelect}
					</PageSelect>
				</div>
				<div style={css.group}>
					<PageInfo
						hidden={!this.props.settings}
						fields={[
							{
								label: 'ID',
								value: this.props.pod.id || 'Unknown',
							},
						]}
					/>
					<PageSwitch
						disabled={this.state.disabled}
						hidden={!this.props.settings}
						label="Delete protection"
						help="Block pod and any attached disks from being deleted."
						checked={pod.delete_protection}
						onToggle={(): void => {
							this.set('delete_protection', !pod.delete_protection);
						}}
					/>
				</div>
			</div>
			<PodWorkspace
				pod={pod}
				podOrig={podOrig}
				activeUnitId={this.props.unitId}
				onActiveUnit={this.props.onUnitSelect}
				sidebar={this.props.sidebar}
				disabled={this.state.disabled}
				unitChanged={this.state.unitChanged || hasDrafts}
				mode={this.props.mode}
				onMode={(mode: string): void => {
					this.props.onMode(mode)
				}}
				onChangeCommit={this.onChangeCommit}
				onEdit={this.onEdit}
			/>
			<PageSave
				style={css.save}
				hidden={!this.state.pod && !this.state.message && !hasDrafts}
				message={this.state.message}
				changed={this.state.changed || hasDrafts}
				disabled={this.state.disabled}
				light={true}
				cancelConfirm={!hasUnitChanges}
				cancelConfirmMsg="Clear unsaved pod changes?"
				buttons={<button
					className="bp5-button bp5-icon-undo"
					style={css.restore}
					hidden={!hasDeleted}
					type="button"
					disabled={this.state.disabled}
					onClick={this.onRestoreUnits}
				>
					Restore Deleted Units
				</button>}
				onCancel={hasUnitChanges ?
					this.onDiscardDialog : this.onDiscard}
				onSave={this.onSaveDialog}
			/>
			<PodSave
				open={this.state.saveDialog}
				disabled={this.state.disabled}
				changes={this.state.saveDialog ? unitChanges : null}
				onClose={(): void => {
					this.setState({
						...this.state,
						saveDialog: false,
					});
				}}
				onConfirm={this.onSaveConfirm}
			/>
			<PodSave
				open={this.state.discardDialog}
				disabled={this.state.disabled}
				discard={true}
				changes={this.state.discardDialog ? unitChanges : null}
				onClose={(): void => {
					this.setState({
						...this.state,
						discardDialog: false,
					});
				}}
				onConfirm={this.onDiscardConfirm}
			/>
		</div>;
	}
}
